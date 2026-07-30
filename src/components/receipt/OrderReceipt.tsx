import { forwardRef } from "react";
import { Order } from "@/lib/storage";
import { format } from "date-fns";
import twelveLogo from "@/assets/twelve-logo.jpg";

interface OrderReceiptProps {
  order: Order;
}

export const OrderReceipt = forwardRef<HTMLDivElement, OrderReceiptProps>(
  ({ order }, ref) => {
    const formatTimestamp = (timestamp: string) => {
      try {
        return format(new Date(timestamp), "MMM dd, yyyy HH:mm:ss");
      } catch {
        return timestamp;
      }
    };

    return (
      <div
        ref={ref}
        className="bg-white text-black p-6 w-[300px] font-mono text-sm"
        style={{ fontFamily: "'Courier New', monospace" }}
      >
        {/* Header */}
        <div className="text-center mb-4">
          <img src={twelveLogo} alt="Twelve Coffee" className="w-16 h-16 mx-auto mb-2 rounded-full" />
          <h1 className="font-bold text-lg">TWELVE COFFEE</h1>
          <p className="text-xs text-gray-600">ROASTERY</p>
        </div>

        <div className="border-t border-dashed border-gray-400 my-3" />

        {/* Order Info */}
        <div className="space-y-1 mb-3">
          <div className="flex justify-between">
            <span>Order #:</span>
            <span className="font-bold">{order.id.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="flex justify-between">
            <span>Date:</span>
            <span>{formatTimestamp(order.timestamp)}</span>
          </div>
          <div className="flex justify-between">
            <span>Cashier:</span>
            <span>{order.employee}</span>
          </div>
          <div className="flex justify-between">
            <span>Status:</span>
            <span className="uppercase">{order.status}</span>
          </div>
        </div>

        <div className="border-t border-dashed border-gray-400 my-3" />

        {/* Order Items */}
        <div className="space-y-2 mb-3">
          <div className="flex justify-between font-bold">
            <span>Item</span>
            <span>Amount</span>
          </div>
          <div className="space-y-1">
            <div className="text-xs break-words">{order.drink}</div>
            <div className="flex justify-between pl-2">
              <span>{order.size}oz × {order.qty}</span>
              <span>₱{order.price.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="border-t border-dashed border-gray-400 my-3" />

        {/* Total */}
        <div className="flex justify-between font-bold text-base mb-3">
          <span>TOTAL</span>
          <span>₱{order.price.toLocaleString()}</span>
        </div>

        {order.notes && (
          <>
            <div className="border-t border-dashed border-gray-400 my-3" />
            <div className="text-xs">
              <p className="font-bold">Notes:</p>
              <p className="italic">{order.notes}</p>
            </div>
          </>
        )}

        {order.status === "cancelled" && order.cancelReason && (
          <>
            <div className="border-t border-dashed border-gray-400 my-3" />
            <div className="text-xs text-red-600">
              <p className="font-bold">CANCELLED</p>
              <p>By: {order.cancelledBy}</p>
              <p>Reason: {order.cancelReason}</p>
            </div>
          </>
        )}

        <div className="border-t border-dashed border-gray-400 my-3" />

        {/* Footer */}
        <div className="text-center text-xs text-gray-600">
          <p>Thank you for your order!</p>
          <p className="mt-1">☕ Twelve Coffee Roastery ☕</p>
        </div>
      </div>
    );
  }
);

OrderReceipt.displayName = "OrderReceipt";
