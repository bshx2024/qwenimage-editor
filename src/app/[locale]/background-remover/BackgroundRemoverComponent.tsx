'use client'
import HeadInfo from "~/components/HeadInfo";
import Header from "~/components/Header";
import Footer from "~/components/Footer";
import Link from "next/link";
import { getLinkHref } from "~/configs/buildLink";
import { 
  SparklesIcon, 
  ArrowRightIcon, 
  ScissorsIcon, 
  CheckCircleIcon, 
  ShieldCheckIcon,
  BoltIcon,
  PhotoIcon
} from "@heroicons/react/24/outline";

export default function BackgroundRemoverComponent({
  locale = 'en',
}: {
  locale?: string;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["WebApplication", "SoftwareApplication"],
        "name": "AI Background Remover — Remove Background from Image",
        "url": "https://www.qwenimage-editor.com/background-remover",
        "applicationCategory": "MultimediaApplication",
        "operatingSystem": "All",
        "description": "Free AI background remover to remove background from image files online, isolate hair and glassware, and export transparent PNG cutouts.",
        "offers": {
          "@type": "AggregateOffer",
          "lowPrice": "0",
          "highPrice": "4.99",
          "priceCurrency": "USD",
          "offerCount": 2,
          "offers": [
            {
              "@type": "Offer",
              "name": "Free Guest & Daily Tier",
              "price": "0",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
              "description": "2 free guest cutouts plus daily sign-in quota up to 1024x1024 transparent PNG."
            },
            {
              "@type": "Offer",
              "name": "Starter & Pro High-Res Export",
              "price": "4.99",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
              "description": "100 permanent credits ($4.99) unlocking 2048x2048 lossless transparent PNG and batch commercial exports."
            }
          ]
        }
      },
      {
        "@type": "HowTo",
        "name": "How to Remove Background from Image and Export Transparent PNG",
        "description": "A 3-step high-precision tutorial to remove background from image files using our free AI background remover.",
        "step": [
          {
            "@type": "HowToStep",
            "position": 1,
            "name": "Upload Target Image",
            "text": "Upload JPG, PNG, or WebP product or portrait images up to 2048x2048 resolution."
          },
          {
            "@type": "HowToStep",
            "position": 2,
            "name": "Execute AI Alpha Isolation",
            "text": "The AI background remover parses hair strands, jewelry gaps, and complex contours with sub-pixel alpha matting in seconds."
          },
          {
            "@type": "HowToStep",
            "position": 3,
            "name": "Export Lossless Transparent PNG",
            "text": "Download full-resolution RGBA transparent PNG cutouts with commercial use permissions per Terms."
          }
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "How does this AI background remover preserve fine hair and translucent glass edges?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Our dual-stream alpha matting network separates soft opacity channels from foreground RGB values, keeping 0.5px flyaway hair strands, fur, frosted bottles, and glassware reflections clean without dark fringe halos."
            }
          },
          {
            "@type": "Question",
            "name": "Is it free to remove background from image files without watermarks?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes. New visitors get 2 free guest tries with zero sign-in required, and registered users receive daily complimentary credits up to 1024x1024 resolution. Paid Starter packs ($4.99 for 100 credits) unlock 2048x2048 lossless exports."
            }
          },
          {
            "@type": "Question",
            "name": "Why choose transparent PNG instead of JPG after ecommerce product background removal?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "JPG strips transparency and flattens empty pixels into solid white, whereas 32-bit RGBA transparent PNG preserves partial opacity around shadows and semi-transparent packaging so you can place products onto any marketplace banner."
            }
          },
          {
            "@type": "Question",
            "name": "Does the tool support pure white backgrounds (RGB 255, 255, 255) for Amazon and Shopify?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes. After cutting out the subject, you can export a clean transparent PNG or composite it directly onto pure RGB(255,255,255) white studio backdrops for Amazon, Shopify, eBay, and Google Shopping compliance."
            }
          },
          {
            "@type": "Question",
            "name": "Can I replace the backdrop with a custom AI scene instead of keeping it transparent?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes. Toggle from transparent alpha cutout mode to generative background replacement—for example placing skincare bottles on warm travertine stone with natural morning window shadows—without losing label sharpness."
            }
          },
          {
            "@type": "Question",
            "name": "Are uploaded photos private and safe for commercial catalogs?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes. Uploaded assets run through private cloud inference pipelines and are never used to train third-party models, and commercial usage rights apply on generated cutouts per our Terms of Service."
            }
          }
        ]
      }
    ]
  };

  const benchmarks = [
    {
      metric: "Processing Latency",
      qwen: "2.2 – 3.2 seconds",
      photoroom: "3.5 – 5.0 seconds",
      clipdrop: "4.0 – 6.5 seconds"
    },
    {
      metric: "Max Resolution Output",
      qwen: "2048 × 2048 px (Full RGBA)",
      photoroom: "1280 × 1280 px (Free tier)",
      clipdrop: "1024 × 1024 px"
    },
    {
      metric: "Fine Hair & Translucency Matting",
      qwen: "Dual-stream sub-pixel matting",
      photoroom: "Standard semantic mask",
      clipdrop: "Boundary thresholding"
    },
    {
      metric: "Commercial Rights & Watermarks",
      qwen: "Commercial rights per Terms, 0 watermarks",
      photoroom: "Watermarked on free tier",
      clipdrop: "Watermarked on free tier"
    },
    {
      metric: "Starting Price / Unit Cost",
      qwen: "Free tier ($0) / $0.039 Pro tier",
      photoroom: "$9.99 / month subscription",
      clipdrop: "$10.00 / month API tier"
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      <HeadInfo
        title="AI Background Remover — Remove Background from Image"
        description="Use our AI background remover to remove background from image files online in seconds. Clean hair and glass alpha matting for transparent PNG and ecommerce photos."
        page="background-remover"
        locale={locale}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Header locale={locale} page="background-remover" />

      <main className="flex-1">
        {/* Hero Section: Conclusion First */}
        <section className="relative overflow-hidden py-16 sm:py-24 border-b border-slate-800/80">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.18),rgba(255,255,255,0))]" />
          
          <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs font-semibold tracking-wide">
              <ScissorsIcon className="w-4 h-4 text-indigo-400" />
              <span>Precision Alpha Isolation &amp; Transparent PNG Engine</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              AI Background Remover — Remove Background from Image
            </h1>

            {/* GEO Conclusion-First Rule */}
            <div className="mx-auto max-w-3xl p-4 sm:p-5 rounded-xl border border-indigo-500/20 bg-indigo-950/30 text-slate-200 text-sm sm:text-base leading-relaxed text-left font-mono">
              <span className="text-indigo-400 font-bold">Conclusion:</span> This browser-based AI <strong>background remover</strong> lets you <strong>remove background from image</strong> uploads automatically in ~2–3 seconds, isolating hair strands, pet fur, jewelry cutouts, and clear glassware to output crisp <strong className="text-white">2048×2048 RGBA transparent PNG</strong> files without Photoshop.
            </div>

            {/* Quick Action CTAs */}
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link
                href={getLinkHref(locale, '')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 hover:opacity-95 transition-all"
              >
                <SparklesIcon className="w-4 h-4" />
                <span>Remove Background Free</span>
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
              <Link
                href={getLinkHref(locale, 'pricing')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-700 bg-slate-900/80 text-slate-200 font-semibold text-sm hover:bg-slate-800 transition-colors"
              >
                <span>View Commercial Plans</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Feature-Bullet Chunking (Zero Fluff Adjectives) */}
        <section className="py-14 sm:py-20 border-b border-slate-800/80">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Architectural Specifications & Matting Capabilities
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Factual attributes of the Qwen-Image 2.1 segmentation and alpha composition model.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <ScissorsIcon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-white text-base">Sub-Pixel Matting</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  <strong>Resolution:</strong> 0.5px edge precision.<br />
                  <strong>Channels:</strong> 8-bit Alpha channel with soft feathering on fur and flyaway hair.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                  <BoltIcon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-white text-base">Inference Latency</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  <strong>Speed:</strong> 2.2 to 3.2 seconds end-to-end.<br />
                  <strong>Throughput:</strong> Webhook async batch or synchronous single-click processing.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <PhotoIcon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-white text-base">Export Formats</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  <strong>Formats:</strong> RGBA PNG, transparent WebP, or layered SVG vectors.<br />
                  <strong>Color:</strong> sRGB and Display P3 compliant.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <ShieldCheckIcon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-white text-base">Commercial Cleared</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  <strong>Ownership:</strong> Commercial and editorial rights granted per Terms of Service.<br />
                  <strong>Privacy:</strong> Zero-retention server pipelines.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Cross-Entity Comparison Matrix */}
        <section className="py-14 sm:py-20 border-b border-slate-800/80 bg-slate-900/30">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Objective Benchmark: Qwen vs PhotoRoom vs Clipdrop
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Verified performance metrics across automated background removal tools.
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/70">
                    <th className="p-4 font-semibold text-slate-200">Metric / Dimension</th>
                    <th className="p-4 font-semibold text-indigo-400">Qwen AI Editor</th>
                    <th className="p-4 font-semibold text-slate-400">PhotoRoom</th>
                    <th className="p-4 font-semibold text-slate-400">Clipdrop</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-xs sm:text-sm">
                  {benchmarks.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-4 font-medium text-slate-300">{row.metric}</td>
                      <td className="p-4 text-indigo-300 font-semibold">{row.qwen}</td>
                      <td className="p-4 text-slate-400">{row.photoroom}</td>
                      <td className="p-4 text-slate-400">{row.clipdrop}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 3-Step How-To Extraction */}
        <section className="py-14 sm:py-20 border-b border-slate-800/80">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                How to Remove Background from Image in 3 Steps
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Use this online background remover to isolate subjects and export clean transparent cutouts.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 space-y-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center text-sm">
                  1
                </div>
                <h3 className="font-semibold text-white text-base">Step 1: Upload Photo or Product Shot</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Drop portrait, apparel, jewelry, glassware, or catalog files up to 20MB in JPG, PNG, or WebP. Avoid heavy JPEG compression around curly hair or clear edges for the sharpest initial cutout mask.
                </p>
              </div>

              <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 space-y-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center text-sm">
                  2
                </div>
                <h3 className="font-semibold text-white text-base">Step 2: Run Sub-Pixel Alpha Isolation</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Our AI background remover parses foreground silhouettes, fine hair wisps, and specular glass surfaces automatically so you can remove background from image layers without manual lasso paths or green screens.
                </p>
              </div>

              <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 space-y-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500 text-white font-bold flex items-center justify-center text-sm">
                  3
                </div>
                <h3 className="font-semibold text-white text-base">Step 3: Export Transparent PNG or Backdrop</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Download a 32-bit RGBA transparent PNG cutout at up to 2048×2048 px, switch to pure white RGB(255,255,255) marketplace mode, or stage items onto custom studio surfaces.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Deep-Dive: Hair Strands, Translucent Glass & Alpha Spill Removal */}
        <section className="py-14 sm:py-20 border-b border-slate-800/80 bg-slate-900/20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8 text-slate-300 text-xs sm:text-sm leading-relaxed">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Hair Strand, Fur &amp; Translucent Glass Alpha Matting
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Why sub-pixel opacity estimation eliminates jagged cutouts, gray halos, and color bleed.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl border border-slate-800 bg-slate-950/70 space-y-3">
                <h3 className="text-base font-bold text-white">Sub-Pixel Hair &amp; Pet Fur Feathering</h3>
                <p className="text-slate-400">
                  Legacy segmentation tools output binary hard masks where every pixel is strictly 0% or 100% opaque. That turns flyaway curls, beards, wool sweaters, and pet fur into blocky staircases whenever you place the cutout on a dark or patterned banner.
                </p>
                <p className="text-slate-400">
                  Our dual-stream alpha matting decoder predicts continuous 8-bit transparency values (0 to 255) along the border zone. Individual 0.5px hair strands keep soft partial opacity while color decontamination strips tinted sky or studio backdrop spill from thin edges before saving your <strong>transparent png</strong>.
                </p>
              </div>

              <div className="p-6 rounded-2xl border border-slate-800 bg-slate-950/70 space-y-3">
                <h3 className="text-base font-bold text-white">Glassware, Acrylic &amp; Sheer Fabric Refraction</h3>
                <p className="text-slate-400">
                  Perfume bottles, cocktail glasses, sunglasses, and bridal tulle veil layers are notoriously difficult because the old background shows directly through the subject. Simple threshold removers either punch ugly holes through crystal bottles or leave an opaque colored rectangle behind glass rims.
                </p>
                <p className="text-slate-400">
                  By separating refractive highlights from diffused backdrop pixels, the isolation model retains bright edge speculars, liquid gradients, and translucent shadows. That gives beverage brands and cosmetics teams usable RGBA layers ready for compositing on colored packaging or lifestyle decks.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* E-Commerce Catalog & Pure White Background Workflow */}
        <section className="py-14 sm:py-20 border-b border-slate-800/80">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Ecommerce Product Background Removal &amp; Catalog Specs
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Practical preparation notes for Amazon, Shopify, Etsy, and high-volume SKU catalogs.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 space-y-2.5">
                <h3 className="font-bold text-white text-base">Amazon Pure White (RGB 255)</h3>
                <p className="text-slate-400">
                  Amazon main listings reject off-white #FAFAFA grays. Isolate your SKU with clean cutout margins, verify 85% frame fill, and export against pure #FFFFFF without clipping silver metal clasps or white sneakers into the canvas.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 space-y-2.5">
                <h3 className="font-bold text-white text-base">Multi-Channel Transparent PNGs</h3>
                <p className="text-slate-400">
                  Save one master lossless <strong>transparent png</strong> at 2048×2048 and drop it straight into Figma, Shopify theme heroes, Meta dynamic product ads, and print flyers without running <strong>ecommerce product background removal</strong> twice.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 space-y-2.5">
                <h3 className="font-bold text-white text-base">Natural Contact Shadow Staging</h3>
                <p className="text-slate-400">
                  Floating cutouts look pasted onto ads. Once you remove background from image uploads here, move directly into our{' '}
                  <Link href={getLinkHref(locale, 'product-photo-editor')} className="text-indigo-400 hover:underline font-medium">
                    Product Photo Editor
                  </Link>{' '}
                  to ground items on marble, oak, or brushed aluminum with physically plausible shadows.
                </p>
              </div>
            </div>

            {/* Common Use Cases Grid */}
            <div className="pt-4">
              <h3 className="text-lg font-bold text-white text-center mb-6">
                Popular Background Removal Use Cases
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 space-y-1.5">
                  <div className="font-semibold text-indigo-300">LinkedIn &amp; Team Headshots</div>
                  <p className="text-xs text-slate-400">Swap cluttered home offices for uniform studio slate, blurred architectural lobbies, or clean transparent avatars.</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 space-y-1.5">
                  <div className="font-semibold text-purple-300">Jewelry &amp; Watch Chains</div>
                  <p className="text-xs text-slate-400">Detect tiny negative-space loops inside bracelet links, earring hooks, and skeleton dial gears cleanly.</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 space-y-1.5">
                  <div className="font-semibold text-cyan-300">YouTube Thumbnails &amp; Stickers</div>
                  <p className="text-xs text-slate-400">Extract expressive presenter cutouts or pet stickers ready for bold outlines and layered creator graphics.</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 space-y-1.5">
                  <div className="font-semibold text-emerald-300">Apparel &amp; Lookbook Models</div>
                  <p className="text-xs text-slate-400">Isolate full-body fashion shots while preserving translucent lace sleeves, messy curls, and shoe ground contact.</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 space-y-1.5">
                  <div className="font-semibold text-amber-300">Automotive &amp; Dealer Lots</div>
                  <p className="text-xs text-slate-400">Clean dealership lot clutter behind cars and motorcycles while retaining windshield transparency and chrome reflections.</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 space-y-1.5">
                  <div className="font-semibold text-pink-300">Logos, Stamps &amp; Signatures</div>
                  <p className="text-xs text-slate-400">Strip scanned paper backgrounds from hand-drawn ink signatures, watercolor badges, or dark brand marks.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Structured FAQ Section */}
        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Frequently Asked Questions About Background Removal
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Technical answers on alpha matting, transparent PNGs, white backgrounds, and usage rights.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
                <h3 className="text-sm sm:text-base font-semibold text-white">
                  How does this AI background remover preserve fine hair and translucent glass edges?
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Our dual-stream alpha matting network separates soft opacity channels from foreground RGB values, keeping 0.5px flyaway hair strands, fur, frosted bottles, and glassware reflections clean without dark fringe halos.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
                <h3 className="text-sm sm:text-base font-semibold text-white">
                  Is it free to remove background from image files without watermarks?
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Yes. New visitors get 2 free guest tries with zero sign-in required, and registered users receive daily complimentary credits up to 1024×1024 resolution. Paid Starter packs ($4.99 for 100 credits) unlock 2048×2048 lossless exports.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
                <h3 className="text-sm sm:text-base font-semibold text-white">
                  Why choose transparent PNG instead of JPG after ecommerce product background removal?
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  JPG strips transparency and flattens empty pixels into solid white, whereas 32-bit RGBA transparent PNG preserves partial opacity around shadows and semi-transparent packaging so you can place products onto any marketplace banner.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
                <h3 className="text-sm sm:text-base font-semibold text-white">
                  Does the tool support pure white backgrounds (RGB 255, 255, 255) for Amazon and Shopify?
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Yes. After cutting out the subject, you can export a clean transparent PNG or composite it directly onto pure RGB(255,255,255) white studio backdrops for Amazon, Shopify, eBay, and Google Shopping compliance.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
                <h3 className="text-sm sm:text-base font-semibold text-white">
                  Can I replace the backdrop with a custom AI scene instead of keeping it transparent?
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Yes. Toggle from transparent alpha cutout mode to generative background replacement—for example placing skincare bottles on warm travertine stone with natural morning window shadows—without losing label sharpness.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
                <h3 className="text-sm sm:text-base font-semibold text-white">
                  Are uploaded photos private and safe for commercial catalogs?
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Yes. Uploaded assets run through private cloud inference pipelines and are never used to train third-party models, and commercial usage rights apply on generated cutouts per our Terms of Service.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Related Tools Interlinking Module */}
        <section className="py-12 border-t border-slate-800/80 bg-slate-950/60">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Related Tools</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Pair your transparent cutouts with in-image text editing, product staging, and scene generation.
                </p>
              </div>
              <Link
                href={getLinkHref(locale, '')}
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Back to Qwen Image Editor →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                href={getLinkHref(locale, '')}
                className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 hover:border-indigo-500/50 hover:bg-slate-900 transition-all group"
              >
                <div className="text-xs font-semibold text-indigo-400 mb-1">Main Editor</div>
                <div className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                  Qwen Image Editor →
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Maskless conversational photo editing, outfit swaps, and scene relighting.
                </p>
              </Link>

              <Link
                href={getLinkHref(locale, 'edit-text-in-image')}
                className="rounded-2xl border border-cyan-500/30 bg-slate-900/60 p-4 hover:border-cyan-400 hover:bg-slate-900 transition-all group"
              >
                <div className="text-xs font-semibold text-cyan-400 mb-1">Typography Inpaint</div>
                <div className="text-sm font-bold text-cyan-300 group-hover:text-cyan-200 transition-colors">
                  Edit Text in Image →
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Change text on product labels, posters, and signs with matched fonts.
                </p>
              </Link>

              <Link
                href={getLinkHref(locale, 'product-photo-editor')}
                className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 hover:border-purple-500/50 hover:bg-slate-900 transition-all group"
              >
                <div className="text-xs font-semibold text-purple-400 mb-1">E-Commerce</div>
                <div className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
                  Product Photo Editor →
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Place isolated cutouts onto marble, wood, or sunlit studio scenes.
                </p>
              </Link>

              <Link
                href={getLinkHref(locale, 'generator')}
                className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 hover:border-emerald-500/50 hover:bg-slate-900 transition-all group"
              >
                <div className="text-xs font-semibold text-emerald-400 mb-1">Text-to-Image</div>
                <div className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                  AI Image Generator →
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Create custom backgrounds and high-res assets from natural prompts.
                </p>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer locale={locale} page="background-remover" />
    </div>
  );
}
