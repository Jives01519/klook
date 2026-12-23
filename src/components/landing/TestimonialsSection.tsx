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
    text: 'Our weekend at the harbour hotel was relaxing from check-in to checkout. The room was comfortable, the staff were welcoming, and the waterfront was just steps away.',
  },
  {
    name: 'Chad Jackson',
    avatar: '',
    initial: 'C',
    initialBg: 'bg-teal-600',
    time: '1 year ago',
    rating: 5,
    text: 'A wonderful way to discover new experiences. The Klook team made planning our trip simple, and we found activities we would never have discovered on our own.',
  },
  {
    name: 'John Nonnemaker',
    avatar: '',
    initial: 'J',
    initialBg: 'bg-blue-600',
    time: '1 year ago',
    rating: 5,
    text: 'Booking was easy, the options were clear, and every activity was a highlight. Klook helped us spend less time planning and more time enjoying the trip.',
  },
  {
    name: 'Nick Tortora',
    avatar: '',
    initial: 'N',
    initialBg: 'bg-orange-600',
    time: '1 year ago',
    rating: 5,
    text: 'We found so many memorable places to visit and things to do. The whole trip felt easier to plan, and we cannot wait to explore somewhere new with Klook.',
  },
  {
    name: 'Sarah Mitchell',
    avatar: '',
    initial: 'S',
    initialBg: 'bg-pink-600',
    time: '8 months ago',
    rating: 5,
    text: 'The boutique hotel was exactly what we wanted: a quiet room, thoughtful service, and an easy walk to the old town. We would happily stay there again.',
  },
  {
    name: 'David Hernandez',
    avatar: '',
    initial: 'D',
    initialBg: 'bg-green-600',
    time: '6 months ago',
    rating: 5,
    text: 'We loved waking up to the garden view and having breakfast at the hotel before exploring the city. The room was clean, calm, and thoughtfully designed.',
  },
  {
    name: 'Maria Lopez',
    avatar: '',
    initial: 'M',
    initialBg: 'bg-red-600',
    time: '5 months ago',
    rating: 5,
    text: 'Our family suite had plenty of space, and the nearby restaurants made evenings easy. The hotel team gave us helpful recommendations for local attractions.',
  },
  {
    name: 'Robert Chen',
    avatar: '',
    initial: 'R',
    initialBg: 'bg-indigo-600',
    time: '4 months ago',
    rating: 5,
    text: 'The mountain lodge was warm and welcoming after a day outdoors. We appreciated the scenic views, comfortable beds, and convenient trail access.',
  },
  {
    name: 'Amanda Foster',
    avatar: '',
    initial: 'A',
    initialBg: 'bg-cyan-600',
    time: '3 months ago',
    rating: 5,
    text: 'The resort made it easy to unwind: our room opened onto the garden, the pool was peaceful, and the staff made us feel at home.',
  },
  {
    name: 'James Parker',
    avatar: '',
    initial: 'J',
    initialBg: 'bg-amber-600',
    time: '2 months ago',
    rating: 5,
    text: 'We found a lovely city-centre hotel with a generous breakfast and a quiet room. The location made it simple to explore on foot.',
  },
  {
    name: 'Emily Watson',
    avatar: '',
    initial: 'E',
    initialBg: 'bg-violet-600',
    time: '1 month ago',
    rating: 5,
    text: 'The suite was spacious, the view over the city was beautiful, and check-in was straightforward. It was a comfortable base for our trip.',
  },
  {
    name: 'Michael Brown',
    avatar: '',
    initial: 'M',
    initialBg: 'bg-emerald-600',
    time: '3 weeks ago',
    rating: 5,
    text: 'A relaxing stay with friendly service and a spotless room. We especially enjoyed the quiet courtyard and the helpful local dining tips.',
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
