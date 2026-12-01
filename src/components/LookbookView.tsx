import { useState } from 'react';
import { ArrowRight, Layers, Lightbulb, Shirt } from 'lucide-react';
import { HERO_EDITORIAL_IMAGE, KNIT_LOOK_IMAGE, MENSWEAR_IMAGE } from '../data/catalog';
import type { ScreenId } from '../types';
import { SafeImage } from './SafeImage';

interface LookbookViewProps {
  onNavigate: (screen: ScreenId, categoryFilter?: string) => void;
}

const LOOKBOOK_SLIDES = [
  {
    image: HERO_EDITORIAL_IMAGE,
    caption: 'Capsule 01 — Sculpted Ivory Wool & Linen Tailoring',
  },
  {
    image: KNIT_LOOK_IMAGE,
    caption: 'Capsule 02 — Sunlit Terrace Ribbed Knitwear',
  },
  {
    image: MENSWEAR_IMAGE,
    caption: 'Capsule 03 — Riviera Charcoal Menswear',
  },
];

export function LookbookView({ onNavigate }: LookbookViewProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [joinedClub, setJoinedClub] = useState(false);

  return (
    <div className="max-w-5xl mx-auto pb-10">
      {/* Editorial Showcase matching reference screenshot #8 */}
      <section className="relative overflow-hidden rounded-3xl bg-white border border-[#ECE7DF]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[500px]">
          <div className="lg:col-span-6 p-6 sm:p-12 flex flex-col justify-between space-y-6 sm:space-y-8">
            <div className="space-y-3 sm:space-y-4">
              <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#1C1917] leading-[1.06]">
                Follow for <span className="text-[#9A7445]">more</span>
              </h1>
              <p className="text-sm sm:text-base text-[#5C564F]">
                curated seasonal stories by Sundas Collection .com
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-white/90 border border-[#E5DDD1] flex items-center justify-center text-[#9A7445] shrink-0">
                  <Shirt className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#1C1917]">Curated fashion capsules</p>
                  <p className="text-xs text-[#6B655E]">Timeless silhouettes designed to layer</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-white/90 border border-[#E5DDD1] flex items-center justify-center text-[#9A7445] shrink-0">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#1C1917]">Quiet luxury craftsmanship</p>
                  <p className="text-xs text-[#6B655E]">Italian wool, calfskin, and Belgian linen</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-white/90 border border-[#E5DDD1] flex items-center justify-center text-[#9A7445] shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#1C1917]">Weekly atelier editions</p>
                  <p className="text-xs text-[#6B655E]">Early access for Gold Members every Friday</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setJoinedClub(true)}
                  className="min-h-[44px] px-6 py-3 rounded-full bg-[#1C1917] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#332E2A] cursor-pointer"
                >
                  <span>{joinedClub ? 'Following Sundas Collection' : 'Follow Sundas Collection'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('discover', 'New In')}
                  className="px-5 py-3 rounded-full bg-white border border-[#D8CFC2] text-sm font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
                >
                  Shop This Edit
                </button>
              </div>

              <div className="flex items-center gap-2">
                {LOOKBOOK_SLIDES.map((s, idx) => (
                  <button
                    key={s.caption}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`View lookbook slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === slideIdx ? 'w-7 bg-[#9A7445]' : 'w-2 bg-[#CFC5B4]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[340px] bg-white">
            <SafeImage
              src={LOOKBOOK_SLIDES[slideIdx].image}
              alt={LOOKBOOK_SLIDES[slideIdx].caption}
              objectPosition="50% 18%"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <p className="hidden sm:block absolute top-8 right-8 font-script text-3xl text-[#9A7445] -rotate-6 drop-shadow-sm">
              Style Lives Here
            </p>
            <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-sm rounded-2xl px-4 py-2.5 border border-[#EFEAE2]">
              <p className="text-xs font-medium text-[#1C1917]">{LOOKBOOK_SLIDES[slideIdx].caption}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
