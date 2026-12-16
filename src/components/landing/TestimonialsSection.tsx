import { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, Star, CheckCircle2 } from 'lucide-react';

const reviews = [
  {
    name: 'Eloisa Magallon',
    avatar: '',
    initial: 'E',
    initialBg: 'bg-purple-600',
    time: '1 year ago',
    rating: 5,
    text: 'We hired Andrew and his team to optimize our Amazon listing and create A+ content for our new product, and they exceeded expectations! They were attentive and responsive, guiding us through every step of the process. Their expertise in Amazon SEO and content creation is top-notch. Our product listing looks fantastic, and we\'ve already seen an increase in traffic and sales. Highly recommend their services to anyone looking to elevate their Amazon presence!',
  },
  {
    name: 'Chad Jackson',
    avatar: '',
    initial: 'C',
    initialBg: 'bg-teal-600',
    time: '1 year ago',
    rating: 5,
    text: 'Great Paid Ad partner! Andrew and the BlueTuskr team have been great additions to our marketing team. They started our Meta advertising from the ground up, and we see a significant improvement in our return on ad spend. They are responsive, creative, and data-driven. We\'re excited to continue growing with them and would highly recommend their services.',
  },
  {
    name: 'John Nonnemaker',
    avatar: '',
    initial: 'J',
    initialBg: 'bg-blue-600',
    time: '1 year ago',
    rating: 5,
    text: 'I can\'t speak highly enough of Blue Tuskr and their outstanding work on our Amazon store! From start to finish, their team displayed exceptional professionalism and expertise. They revamped our product listings with compelling copy and optimized keywords, resulting in a significant boost in visibility and sales. Their strategic approach to PPC campaigns was a game changer for us.',
  },
  {
    name: 'Nick Tortora',
    avatar: '',
    initial: 'N',
    initialBg: 'bg-orange-600',
    time: '1 year ago',
    rating: 5,
    text: 'Working with BlueTuskr has been a game-changer for our company. From the outset, their team demonstrated a deep understanding of Google Ads and tailored a strategy that was perfectly aligned with our business goals. The results have been nothing short of impressive — our click-through rates have soared, and our conversion rates have seen a substantial increase.',
  },
  {
    name: 'Sarah Mitchell',
    avatar: '',
    initial: 'S',
    initialBg: 'bg-pink-600',
    time: '8 months ago',
    rating: 5,
    text: 'Absolutely incredible experience working with this team! They took our brand from zero to hero on Amazon in record time. Their attention to detail in crafting our brand storefront, A+ content, and PPC campaigns was remarkable. Revenue increased by over 200% within the first quarter. Communication was always prompt, and they provided regular detailed reports so we could track progress in real time.',
  },
  {
    name: 'David Hernandez',
    avatar: '',
    initial: 'D',
    initialBg: 'bg-green-600',
    time: '6 months ago',
    rating: 5,
    text: 'We have been working with the team for over a year now and the results speak for themselves. Our organic search traffic has tripled, and our paid campaigns are generating an incredible ROI. They truly understand e-commerce marketing and bring innovative ideas to the table every month. The team is responsive, knowledgeable, and genuinely invested in our success.',
  },
  {
    name: 'Maria Lopez',
    avatar: '',
    initial: 'M',
    initialBg: 'bg-red-600',
    time: '5 months ago',
    rating: 5,
    text: 'The best marketing agency we\'ve ever worked with, hands down. They managed our entire Amazon advertising strategy and helped us launch three new products successfully. Their keyword research and competitor analysis were incredibly thorough. Our ACoS dropped significantly while sales volume doubled. Highly recommend to any brand serious about growth.',
  },
  {
    name: 'Robert Chen',
    avatar: '',
    initial: 'R',
    initialBg: 'bg-indigo-600',
    time: '4 months ago',
    rating: 5,
    text: 'Outstanding team with deep expertise in marketplace optimization. They revamped our Walmart and Amazon listings, implemented a robust advertising strategy, and delivered measurable results within weeks. Their monthly strategy calls are incredibly valuable, and they always come prepared with data-driven recommendations. Couldn\'t be happier with the partnership.',
  },
  {
    name: 'Amanda Foster',
    avatar: '',
    initial: 'A',
    initialBg: 'bg-cyan-600',
    time: '3 months ago',
    rating: 5,
    text: 'From social media management to paid advertising, this team does it all exceptionally well. They helped us build a cohesive brand presence across all channels and the engagement rates have been phenomenal. Their content creation team is creative and always on brand. Sales have increased by 150% since we started working together.',
  },
  {
    name: 'James Parker',
    avatar: '',
    initial: 'J',
    initialBg: 'bg-amber-600',
    time: '2 months ago',
    rating: 5,
    text: 'Partnering with this agency was one of the best decisions we made for our DTC brand. Their Shopify optimization and email marketing campaigns have driven incredible results. They set up our entire Klaviyo flow strategy and we saw a 40% increase in repeat purchases within the first two months. Professional, data-driven, and truly passionate about what they do.',
  },
  {
    name: 'Emily Watson',
    avatar: '',
    initial: 'E',
    initialBg: 'bg-violet-600',
    time: '1 month ago',
    rating: 5,
    text: 'An exceptional e-commerce marketing team. They helped us scale from $50K to $200K in monthly revenue in under 6 months. Their expertise spans Amazon, Shopify, and Meta ads, and they seamlessly coordinate strategies across all channels. The reporting is transparent and the team always goes above and beyond. Cannot recommend enough!',
  },
  {
    name: 'Michael Brown',
    avatar: '',
    initial: 'M',
    initialBg: 'bg-emerald-600',
    time: '3 weeks ago',
    rating: 5,
    text: 'We were struggling with our Amazon PPC campaigns before finding this team. They completely restructured our ad strategy, introduced new campaign types we hadn\'t considered, and optimized our bids for maximum efficiency. Our TACoS dropped from 25% to 12%, and overall sales are up 180%. Their expertise is unmatched in the e-commerce space.',
  },
];

const CARDS_PER_PAGE = 4;
const MOBILE_CARDS = 2;

function ReviewCard({ review }: { review: typeof reviews[0] }) {
  const [expanded, setExpanded] = useState(false);
  const truncateLen = 220;
  const needsTruncate = review.text.length > truncateLen;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 md:p-7 flex flex-col min-w-[200px] w-[200px] sm:w-auto sm:min-w-0 min-h-[200px] md:min-h-[320px] shrink-0">
      <div className="flex items-center gap-2 md:gap-3 mb-2">
        <div className={`h-8 w-8 md:h-12 md:w-12 rounded-full ${review.initialBg} flex items-center justify-center text-white font-bold text-xs md:text-base shrink-0`}>
          {review.initial}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs md:text-base text-gray-900 truncate">{review.name}</span>
            <CheckCircle2 className="h-3 w-3 md:h-4 md:w-4 text-blue-500 shrink-0" />
          </div>
          <div className="flex items-center gap-1 md:gap-1.5 text-[11px] md:text-sm text-gray-400">
            <svg className="h-3 w-3 md:h-3.5 md:w-3.5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <span>{review.time}</span>
          </div>
        </div>
      </div>
      <div className="flex gap-0.5 mb-2 md:mb-3">
        {Array.from({ length: review.rating }).map((_, i) => (
          <Star key={i} className="h-3 w-3 md:h-4 md:w-4 fill-amber-400 text-amber-400" />
        ))}
      </div>
      <p className="text-xs md:text-[15px] text-gray-700 leading-relaxed flex-1">
        {expanded || !needsTruncate
          ? review.text
          : review.text.slice(0, truncateLen) + '…'}
      </p>
      {needsTruncate && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-xs md:text-[15px] text-gray-400 hover:text-gray-600 mt-2 md:mt-3 text-left transition-colors font-medium"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

export default function TestimonialsSection() {
  const [page, setPage] = useState(0);
  const totalPages = Math.ceil(reviews.length / CARDS_PER_PAGE);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentReviews = reviews.slice(
    page * CARDS_PER_PAGE,
    page * CARDS_PER_PAGE + CARDS_PER_PAGE
  );

  const goTo = (p: number) => {
    setPage(p);
    containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <section className="w-full bg-white py-6 md:py-16" ref={containerRef}>
      <div className="container max-w-7xl mx-auto px-3 md:px-6">
        {/* Google header bar */}
        <div className="border border-gray-200 rounded-lg p-2.5 md:p-4 mb-4 md:mb-6 flex items-center gap-2 md:gap-3">
          <svg className="h-5 w-5 md:h-7 md:w-7 shrink-0" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span className="text-sm md:text-lg font-medium text-gray-900">Google</span>
          <span className="text-sm md:text-lg font-semibold text-gray-900">4.9</span>
        </div>

        {/* Rating summary + CTA */}
        <div className="flex flex-row items-center justify-between mb-5 md:mb-8 gap-3 md:gap-4">
          <div>
            <h3 className="text-base md:text-xl font-semibold text-gray-900 mb-1">
              <span className="text-blue-600">Google</span> Reviews
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-sm md:text-lg font-bold text-gray-900">4.9</span>
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 md:h-5 md:w-5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span className="text-xs md:text-sm text-gray-400">({reviews.length})</span>
            </div>
          </div>
          <a
            href="#"
            className="inline-flex items-center px-3 py-1.5 md:px-5 md:py-2.5 rounded-full border-2 border-blue-600 text-blue-600 text-xs md:text-sm font-semibold hover:bg-blue-600 hover:text-white transition-colors whitespace-nowrap"
          >
            Review us on Google
          </a>
        </div>

        {/* Review cards grid */}
        <div className="relative">
          {/* Left arrow */}
          <button
            onClick={() => goTo(Math.max(0, page - 1))}
            disabled={page === 0}
            className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white border border-gray-200 shadow-md flex items-center justify-center disabled:opacity-30 hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>

          <div className="flex overflow-x-auto gap-3 md:gap-4 px-2 md:px-6 snap-x snap-mandatory scrollbar-hide sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
            {currentReviews.map((review) => (
              <div key={review.name + page} className="snap-start">
                <ReviewCard review={review} />
              </div>
            ))}
          </div>

          {/* Right arrow */}
          <button
            onClick={() => goTo(Math.min(totalPages - 1, page + 1))}
            disabled={page === totalPages - 1}
            className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white border border-gray-200 shadow-md flex items-center justify-center disabled:opacity-30 hover:bg-gray-50 transition-colors"
          >
            <ChevronRight className="h-5 w-5 text-gray-600" />
          </button>
        </div>

        {/* Dots */}
        <div className="flex items-center justify-center gap-2 mt-8">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                i === page ? 'bg-gray-800' : 'bg-gray-300'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
