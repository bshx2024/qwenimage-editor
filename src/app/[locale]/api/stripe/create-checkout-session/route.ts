import {stripe} from '~/libs/stripe';
import {createOrRetrieveCustomer} from '~/libs/handle-stripe';
import {getURL} from '~/libs/helpers';
import Stripe from 'stripe';
import {getDb} from "~/libs/db";
import {extractClientIp, isUserOrIpBanned} from "~/servers/moderation";

export async function POST(req: Request) {
  const db = getDb();
  if (req.method === 'POST') {
    // 1. Destructure the price and quantity from the POST body
    const {price, quantity = 1, metadata = {}, redirectUrl, user_id} = await req.json();
    const clientIp = extractClientIp(req);

    // 1.5 Consecutive Violation Ban Check (block banned users/IPs from checkout)
    const banStatus = await isUserOrIpBanned({ userId: user_id, ip: clientIp });
    if (banStatus.banned) {
      return new Response(
        JSON.stringify({
          error: 'ACCOUNT_BANNED',
          message: banStatus.reason || 'Your account or IP has been suspended due to repeated content safety violations.',
        }),
        { status: 403 }
      );
    }

    try {
      // 2. select user
      const userInfoRes = await db.query('select * from user_info where user_id = $1', [user_id]);
      const userInfoRow = userInfoRes.rows;
      if (userInfoRow.length <= 0) {
        return new Response(JSON.stringify({message: 'Not have user'}), {
          status: 200
        });
      }
      const userInfo = userInfoRow[0];
      const userEmail = userInfo.email;

      // Check if user already has an active subscription to prevent duplicate recurring billing
      if (price.type === 'recurring') {
        const activeSubRes = await db.query(
          "select * from stripe_subscriptions where user_id = $1 and status in ('active', 'trialing') limit 1",
          [user_id]
        );
        if (activeSubRes.rows.length > 0) {
          return new Response(
            JSON.stringify({
              message: "User already has an active subscription. Please manage via customer portal.",
              alreadySubscribed: true,
            }),
            { status: 400 }
          );
        }
      }

      // 3. Retrieve or create the customer in Stripe
      const customer = await createOrRetrieveCustomer({
        user_id: user_id,
        email: userEmail
      });

      let redirectPath = `${getURL()}`;
      if (redirectUrl) {
        redirectPath = `${getURL()}${redirectUrl}`;
      }

      // 4. Prepare attribution metadata
      const enrichedMetadata = {
        ...(metadata || {}),
        user_id: user_id,
        user_email: userEmail,
        credits: String(price.credits || 100),
        first_source: userInfo.first_source || '',
        first_medium: userInfo.first_medium || '',
        first_campaign: userInfo.first_campaign || '',
        first_landing: userInfo.first_landing || '',
        register_country: userInfo.register_country || '',
      };

      // 5. Create a checkout session in Stripe
      let session: Stripe.Response<Stripe.Checkout.Session>;
      if (price.type === 'recurring') {
        // @ts-ignore
        session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          billing_address_collection: 'auto',
          customer,
          customer_update: {
            address: 'auto'
          },
          line_items: [
            {
              price: price.id,
              quantity
            }
          ],
          mode: 'subscription',
          allow_promotion_codes: true,
          subscription_data: {
            trial_from_plan: true,
            metadata: enrichedMetadata
          },
          metadata: enrichedMetadata,
          success_url: redirectPath,
          cancel_url: redirectPath
        });
      } else if (price.type === 'one_time') {
        session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          billing_address_collection: 'auto',
          customer,
          customer_update: {
            address: 'auto'
          },
          line_items: [
            {
              price: price.id,
              quantity
            }
          ],
          mode: 'payment',
          allow_promotion_codes: true,
          metadata: enrichedMetadata,
          success_url: redirectPath,
          cancel_url: redirectPath
        });
      }

      if (session) {
        return new Response(JSON.stringify({sessionId: session.id}), {
          status: 200
        });
      } else {
        return new Response(
          JSON.stringify({
            error: {statusCode: 500, message: 'Session is not defined'}
          }),
          {status: 200}
        );
      }
    } catch (err: any) {
      console.log(err);
      return new Response(JSON.stringify(err), {status: 500});
    }
  } else {
    return new Response(JSON.stringify({message: 'Method Not Allowed'}), {
      status: 200
    });
  }
}
