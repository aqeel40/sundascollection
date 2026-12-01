import { useState } from 'react';
import {
  ArrowRight,
  Box,
  Check,
  MapPin,
  MessageSquareText,
  Package,
  Truck,
  X,
} from 'lucide-react';
import { HERO_EDITORIAL_IMAGE } from '../data/catalog';
import { ORDER_STEPS } from '../lib/commerce';
import { formatMoney, formatMoneyParts, getCountryByCode } from '../lib/countries';
import type { OrderRecord, ScreenId } from '../types';
import { SafeImage } from './SafeImage';

interface OrderTrackingViewProps {
  orders: OrderRecord[];
  currencyCode: string;
  greetingTitle?: string;
  greetingMessage?: string;
  personalGreeting?: string | null;
  onAdvanceOrder: (orderNumber: string) => Promise<void>;
  onNavigate: (screen: ScreenId) => void;
}

export function OrderTrackingView({
  orders,
  currencyCode,
  greetingTitle,
  greetingMessage,
  personalGreeting,
  onAdvanceOrder,
  onNavigate,
}: OrderTrackingViewProps) {
  const [selectedOrderNum, setSelectedOrderNum] = useState<string | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  const activeOrder =
    orders.find((o) => o.orderNumber === selectedOrderNum) || orders[0] || null;

  if (!activeOrder) {
    return (
      <div className="bg-white rounded-3xl border border-[#EFEAE2] p-12 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-[#FAF7F2] border border-[#EFEAE2] flex items-center justify-center mx-auto text-[#9A7445]">
          <Package className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-2xl font-medium text-[#1C1917]">No Orders Yet</h1>
        <p className="text-sm text-[#6B655E] max-w-sm mx-auto">
          Once you complete a purchase, live shipment tracking and archival receipts appear here.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('discover')}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1C1917] text-white text-sm font-medium cursor-pointer"
        >
          <span>Explore Collection</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const placedDate = new Date(activeOrder.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleTrackStep = async () => {
    setAdvancing(true);
    try {
      await onAdvanceOrder(activeOrder.orderNumber);
    } finally {
      setAdvancing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* Greeting & Confirmation Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-white border border-[#ECE7DF]">
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center">
          <div className="sm:col-span-7 p-6 sm:p-8 space-y-2">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
              ORDER CONFIRMED
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917] leading-tight">
              {greetingTitle || 'Thank You For Your Order!'}
            </h1>
            <p className="text-sm text-[#5C564F] leading-relaxed">
              {personalGreeting ||
                greetingMessage ||
                "Your style is on the way. We've received your order and it's being prepared with care."}
            </p>
          </div>
          <div className="sm:col-span-5 h-44 sm:h-52 relative bg-[#FAF9F7] p-3 flex items-center justify-center">
            <SafeImage
              src={activeOrder.items[0]?.image || HERO_EDITORIAL_IMAGE}
              alt="Order confirmed"
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      </section>

      {/* Order switcher if multiple orders exist */}
      {orders.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {orders.map((ord) => {
            const active = ord.orderNumber === activeOrder.orderNumber;
            return (
              <button
                key={ord.orderNumber}
                type="button"
                onClick={() => setSelectedOrderNum(ord.orderNumber)}
                className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer tabular-nums ${
                  active
                    ? 'bg-[#1C1917] text-white'
                    : 'bg-white border border-[#EFEAE2] text-[#5C564F] hover:border-[#9A7445]'
                }`}
              >
                Order #{ord.orderNumber}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Tracking Card */}
      <section className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FAF5EE] border border-[#EFEAE2] flex items-center justify-center text-[#9A7445]">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-sans text-lg sm:text-xl font-bold tracking-tight text-[#1C1917] tabular-nums">
                Order #{activeOrder.orderNumber}
              </h2>
              <p className="text-xs sm:text-[13px] text-[#57534E]">Placed on {placedDate}</p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-[#F3E9D8] text-[#7A592C] text-xs font-semibold">
            {activeOrder.status}
          </span>
        </div>

        {/* 5-step Shipment Timeline */}
        <div className="relative pt-2">
          <div
            aria-hidden="true"
            className="absolute top-[26px] left-[10%] right-[10%] h-[2px] border-t-2 border-dashed border-[#DFD6C7]"
          />
          {activeOrder.statusStep > 0 && (
            <div
              aria-hidden="true"
              style={{
                width: `${(Math.min(4, activeOrder.statusStep) / 4) * 80}%`,
              }}
              className="absolute top-[26px] left-[10%] h-[2px] bg-[#9A7445] transition-all duration-300"
            />
          )}
          <div className="grid grid-cols-5 gap-1 sm:gap-2 relative">
            {ORDER_STEPS.map((label, idx) => {
              const completed = idx < activeOrder.statusStep;
              const current = idx === activeOrder.statusStep;
              return (
                <div key={label} className="flex flex-col items-center text-center gap-1.5 sm:gap-2 relative">
                  <div
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs font-semibold z-10 ${
                      completed
                        ? 'bg-[#9A7445] text-white'
                        : current
                          ? 'bg-[#F3E9D8] border-2 border-[#9A7445] text-[#9A7445]'
                          : 'bg-[#F4EFE6] text-[#9C948A] border border-[#E6DEC9]'
                    }`}
                  >
                    {completed ? (
                      <Check className="w-4 h-4" />
                    ) : current ? (
                      <Truck className="w-4 h-4" />
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <span
                    className={`text-[10px] sm:text-[11px] leading-tight font-medium break-words ${
                      completed || current ? 'text-[#1C1917]' : 'text-[#8C847B]'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Estimated Delivery Box */}
        <div className="rounded-2xl bg-[#FAF7F2] border border-[#EFEAE2] p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-white border border-[#EFEAE2] flex items-center justify-center text-[#9A7445] shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#57534E]">Estimated Delivery</p>
            <p className="font-sans text-base sm:text-lg font-semibold tracking-tight text-[#1C1917] tabular-nums">
              {activeOrder.estimatedDelivery}
            </p>
            <p className="text-xs text-[#57534E]">
              {activeOrder.statusStep >= 4
                ? 'Package delivered to your address.'
                : 'Your package is moving through our atelier carrier network.'}
            </p>
          </div>
        </div>

        {/* Order Items */}
        <div className="space-y-3">
          {activeOrder.items.map((item, idx) => (
            <div
              key={`${item.productId}-${idx}`}
              className="flex items-center gap-4 p-3 rounded-2xl border border-[#EFEAE2]"
            >
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#FAF9F7] p-1 border border-[#EFEAE2] shrink-0 flex items-center justify-center">
                <SafeImage
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-sans text-sm sm:text-base font-semibold text-[#1C1917] truncate">
                  {item.title}
                </p>
                <p className="text-sm font-bold text-[#1C1917] tabular-nums">
                  {formatMoney(item.price, currencyCode)}
                </p>
                <p className="text-xs text-[#57534E]">
                  Size: {item.size} | Color: {item.color} | Qty: {item.quantity}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Shipping Address */}
        <div className="rounded-2xl border border-[#EFEAE2] p-4 flex items-start gap-3">
          <MapPin className="w-5 h-5 text-[#9A7445] mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="text-xs text-[#6B655E]">
              Shipping Destination ({getCountryByCode(activeOrder.countryCode).flag}{' '}
              {activeOrder.shippingAddress.countryName || getCountryByCode(activeOrder.countryCode).name})
            </p>
            <p className="font-medium text-[#1C1917]">{activeOrder.shippingAddress.fullName}</p>
            <p className="text-xs text-[#6B655E]">
              {activeOrder.shippingAddress.street}, {activeOrder.shippingAddress.cityStateZip}
            </p>
            {activeOrder.shippingNotes && (
              <div className="mt-2.5 pt-2.5 border-t border-[#EFEAE2] flex items-start gap-2">
                <MessageSquareText className="w-3.5 h-3.5 text-[#9A7445] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-medium text-[#6B655E]">
                    Shipping Instructions / Gift Note
                  </p>
                  <p className="text-xs text-[#1C1917] whitespace-pre-wrap break-words mt-0.5">
                    {activeOrder.shippingNotes}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Dual Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={handleTrackStep}
            disabled={advancing || activeOrder.statusStep >= 4}
            className="h-12 rounded-full bg-[#1C1917] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#332E2A] disabled:opacity-50 cursor-pointer"
          >
            <span>
              {activeOrder.statusStep >= 4
                ? 'Delivered'
                : advancing
                  ? 'Updating Carrier…'
                  : 'Refresh Carrier Status'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setDetailsModalOpen(true)}
            className="h-12 rounded-full bg-white border border-[#D8CFC2] text-[#1C1917] text-sm font-medium flex items-center justify-center gap-2 hover:border-[#9A7445] cursor-pointer"
          >
            <span>View Order Details</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Receipt / Order Details Modal */}
      {detailsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Order Receipt"
        >
          <div className="bg-white rounded-3xl border border-[#EFEAE2] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-lg sm:text-xl font-bold tracking-tight text-[#1C1917] tabular-nums">
                Order #{activeOrder.orderNumber}
              </h2>
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                aria-label="Close order details"
                className="w-9 h-9 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#1C1917] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-sm border-y border-[#EFEAE2] py-4">
              <div className="flex justify-between text-[#5C564F]">
                <span>Payment</span>
                <span className="text-[#1C1917] font-medium">
                  {activeOrder.paymentSummary} ({activeOrder.paymentStatus || 'Captured'})
                </span>
              </div>
              <div className="flex justify-between text-[#5C564F]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatMoney(activeOrder.subtotal, currencyCode)}</span>
              </div>
              {activeOrder.discount > 0 && (
                <div className="flex justify-between text-[#5E7448]">
                  <span>Discount</span>
                  <span className="tabular-nums">−{formatMoney(activeOrder.discount, currencyCode)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C564F]">
                <span>Shipping ({activeOrder.shippingMethod})</span>
                <span className="tabular-nums">
                  {activeOrder.shippingCost === 0 ? 'Free' : formatMoney(activeOrder.shippingCost, currencyCode)}
                </span>
              </div>
              <div className="flex justify-between text-[#5C564F]">
                <span>Tax / VAT</span>
                <span className="tabular-nums">{formatMoney(activeOrder.tax, currencyCode)}</span>
              </div>
              {activeOrder.shippingNotes && (
                <div className="pt-2 border-t border-[#F4EFE6] space-y-1">
                  <span className="text-xs text-[#6B655E] block">Delivery / Gift Note</span>
                  <p className="text-xs text-[#1C1917] whitespace-pre-wrap break-words">
                    {activeOrder.shippingNotes}
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-base font-semibold text-[#1C1917]">Total Paid</span>
              {(() => {
                const paidParts = formatMoneyParts(activeOrder.total, currencyCode);
                return (
                  <span className="font-sans text-xl font-bold text-[#1C1917] tabular-nums inline-flex items-baseline gap-1.5">
                    {paidParts.prefix && (
                      <span className="text-xs font-semibold text-[#78716C] uppercase">
                        {paidParts.prefix}
                      </span>
                    )}
                    <span>{paidParts.amount}</span>
                  </span>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
