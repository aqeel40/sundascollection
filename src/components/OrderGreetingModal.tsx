import { ArrowRight, CheckCircle2, MessageSquareText, Sparkles, Truck, X } from 'lucide-react';
import { formatMoneyParts } from '../lib/countries';
import type { OrderRecord } from '../types';
import { BrandLogo } from './BrandLogo';

interface OrderGreetingModalProps {
  open: boolean;
  order: OrderRecord | null;
  customerName: string;
  greetingTitle: string;
  greetingMessage: string;
  personalGreeting?: string | null;
  currencyCode: string;
  onClose: () => void;
  onTrackOrder: () => void;
  onContinueShopping: () => void;
}

const CONFETTI_PIECES = [
  { left: '10%', delay: '0s', color: '#9A7445' },
  { left: '22%', delay: '0.35s', color: '#D4B07A' },
  { left: '36%', delay: '0.15s', color: '#1C1917' },
  { left: '52%', delay: '0.5s', color: '#C8A26A' },
  { left: '68%', delay: '0.2s', color: '#9A7445' },
  { left: '82%', delay: '0.45s', color: '#DFCFC5' },
  { left: '91%', delay: '0.1s', color: '#D4B07A' },
];

export function OrderGreetingModal({
  open,
  order,
  customerName,
  greetingTitle,
  greetingMessage,
  personalGreeting,
  currencyCode,
  onClose,
  onTrackOrder,
  onContinueShopping,
}: OrderGreetingModalProps) {
  if (!open || !order) return null;

  const firstName = customerName.trim().split(/\s+/)[0] || 'Valued Guest';
  const totalParts = formatMoneyParts(order.total, currencyCode);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Order Confirmation Greeting"
    >
      <div className="relative bg-white rounded-3xl border border-[#E5D7C3] max-w-lg w-full overflow-hidden shadow-2xl animate-greeting-pop">
        {/* Luxury gold & ivory celebration confetti canopy */}
        <div className="relative h-28 bg-gradient-to-br from-[#FAF5EC] via-[#FFFDF9] to-[#F3E9D8] border-b border-[#EFEAE2] flex items-center justify-center overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            {CONFETTI_PIECES.map((piece, idx) => (
              <span
                key={idx}
                style={{
                  left: piece.left,
                  animationDelay: piece.delay,
                  backgroundColor: piece.color,
                }}
                className="animate-confetti-piece absolute top-2 w-2.5 h-2.5 rounded-xs opacity-0"
              />
            ))}
          </div>

          <div className="relative flex flex-col items-center gap-1.5 z-10">
            <div className="w-12 h-12 rounded-2xl bg-[#1C1917] text-[#D4B07A] flex items-center justify-center shadow-md border border-[#9A7445]/40">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>Order Confirmed</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close celebration greeting"
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/95 border border-[#ECE7DF] flex items-center justify-center text-[#5C564F] hover:text-[#1C1917] cursor-pointer z-20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-7 space-y-5 text-center">
          <div className="flex justify-center">
            <BrandLogo size="sm" />
          </div>

          <div className="space-y-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917] leading-tight">
              Thank You, {firstName}!
            </h2>
            <p className="text-sm font-semibold text-[#9A7445]">{greetingTitle}</p>
            <p className="text-xs sm:text-sm text-[#5C564F] leading-relaxed">
              {personalGreeting || greetingMessage}
            </p>
          </div>

          {/* Order Receipt Summary Box */}
          <div className="rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] p-4 text-left space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-[#ECE7DF] pb-2">
              <span className="text-[#6B655E]">Order Reference</span>
              <span className="font-semibold text-[#1C1917] tabular-nums">#{order.orderNumber}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[#6B655E]">Total Paid ({order.paymentSummary})</span>
              <span className="font-sans font-bold text-sm text-[#1C1917] tabular-nums">
                <span
                  className={`text-[11px] font-semibold text-[#78716C] uppercase ${
                    totalParts.prefix.length > 1 ? 'mr-1' : 'mr-0.5'
                  }`}
                >
                  {totalParts.prefix}
                </span>
                {totalParts.amount}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[#5C564F] pt-0.5">
              <Truck className="w-3.5 h-3.5 text-[#9A7445] shrink-0" />
              <span>Estimated Delivery: {order.estimatedDelivery}</span>
            </div>

            {order.shippingNotes && (
              <div className="pt-2 border-t border-[#ECE7DF] flex items-start gap-2">
                <MessageSquareText className="w-3.5 h-3.5 text-[#9A7445] mt-0.5 shrink-0" />
                <p className="text-[#5C564F] whitespace-pre-wrap break-words">
                  Saved Note: <strong className="text-[#1C1917] font-medium">{order.shippingNotes}</strong>
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onTrackOrder}
              className="h-11 rounded-full bg-[#1C1917] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#332E2A] cursor-pointer"
            >
              <span>Track Order</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onContinueShopping}
              className="h-11 rounded-full bg-[#FAF7F2] border border-[#E5DDD1] text-[#1C1917] text-xs sm:text-sm font-medium hover:border-[#9A7445] cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
