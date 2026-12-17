import React from "react";
import {
  ArrowLeft,
  Send,
  Receipt,
  CreditCard,
  Plus,
  Minus,
  X,
  ChefHat,
  Beer,
  Clock,
  UtensilsCrossed,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BillTemplate } from "./BillTemplate";
import { usePrint } from "@/hooks/usePrint";
import { useRef, useState, useEffect } from "react";
import { MenuGrid } from "./MenuGrid";
import { CheckoutModal } from "./CheckoutModal";
import { SplitBillModal } from "./SplitBillModal";
import { PinPad } from "./PinPad";
import {
  useCreateSale,
  useCreateKDSOrder,
  useActiveSession,
  useCheckoutSession,
  useCreateDiningSession,
  useCompany,
} from "@/lib/api-hooks";
import { KOTTemplate } from "./KOTTemplate";

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  status: "pending" | "preparing" | "ready" | "served";
  round: number;
  station: "kitchen" | "bar";
}

interface SessionViewProps {
  tableNumber: string;
  onBack: () => void;
}

export const SessionView: React.FC<SessionViewProps> = ({ tableNumber, onBack }) => {
  const billRef = useRef<HTMLDivElement>(null);
  const kotRef = useRef<HTMLDivElement>(null);
  const { printElement } = usePrint();
  const createSale = useCreateSale();
  const createKDSOrder = useCreateKDSOrder();
  const checkoutSession = useCheckoutSession();
  const createDiningSession = useCreateDiningSession();

  const { data: activeSession, isLoading: sessionLoading } = useActiveSession(tableNumber);

  const [viewMode, setViewMode] = useState<"history" | "menu">("history");
  const [showCheckout, setShowCheckout] = useState(false);
  const [paidSaleInfo, setPaidSaleInfo] = useState<{
    saleNumber: string;
    paymentMethod: string;
    amountPaid: number;
    changeAmount: number;
  } | null>(null);
  const [showSplit, setShowSplit] = useState(false);
  const [showManagerPin, setShowManagerPin] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    type: "void" | "discount";
    payload: any;
  } | null>(null);

  const MANAGER_PIN = "0000";
  const [orderHistory, setOrderHistory] = useState<OrderItem[]>([]);

  // Sync database session data to local order history
  useEffect(() => {
    if (activeSession && activeSession.tickets) {
      const flattenedItems: OrderItem[] = [];

      activeSession.tickets.forEach((ticket: any, index: number) => {
        const round = index + 1; // Backend doesn't have rounds yet, so we use ticket sequence
        ticket.items.forEach((item: any) => {
          flattenedItems.push({
            id: String(item.id),
            name: item.product_name,
            quantity: item.quantity,
            price: item.price || 0, // We might need to ensure price is in the serializer
            status: ticket.status as any,
            round: round,
            station: ticket.station as any,
          });
        });
      });

      setOrderHistory(flattenedItems);
    }
  }, [activeSession]);

  const [draftItems, setDraftItems] = useState<any[]>([]);

  const handleAddItem = (product: any) => {
    setDraftItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...prev, { ...product, quantity: 1, price: product.selling_price }];
    });
  };

  const handleRemoveDraft = (id: string) => {
    setDraftItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleVoidItem = (id: string) => {
    setPendingAction({ type: "void", payload: id });
    setShowManagerPin(true);
  };

  const confirmVoidItem = () => {
    if (pendingAction?.type === "void") {
      setOrderHistory((prev) => prev.filter((item) => item.id !== pendingAction.payload));
      setShowManagerPin(false);
      setPendingAction(null);
    }
  };

  const handleSendToKitchen = async () => {
    try {
      const nextRound = Math.max(...orderHistory.map((h) => h.round), 0) + 1;

      const kdsPayload = {
        table_number: tableNumber,
        round: nextRound,
        items: draftItems.map((d) => ({
          product_id: d.id,
          name: d.name,
          quantity: d.quantity,
          station: d.category_type === "bar" ? "bar" : "kitchen",
        })),
      };

      // 1. Send to Backend KDS
      await createKDSOrder.mutateAsync(kdsPayload);

      // 2. Print Physical KOT
      if (kotRef.current) {
        await printElement(kotRef.current);
      }

      // 3. Update Local State
      const newItems: OrderItem[] = draftItems.map((d) => ({
        id: Math.random().toString(),
        name: d.name,
        quantity: d.quantity,
        price: d.selling_price || d.price,
        status: "pending",
        round: nextRound,
        station: d.category_type === "bar" ? "bar" : "kitchen",
      }));

      setOrderHistory((prev) => [...prev, ...newItems]);
      setDraftItems([]);
    } catch (err) {
      console.error("Failed to send order to kitchen:", err);
    }
  };

  const { data: company } = useCompany();
  const isTaxInclusive = company?.tax_inclusive_pricing ?? true;

  const rounds = Array.from(new Set(orderHistory.map((item) => item.round))).sort((a, b) => b - a);
  const subtotal = orderHistory.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const draftTotal = draftItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const billSubtotal = subtotal + draftTotal;
  const billTax = isTaxInclusive ? (billSubtotal * 16) / 116 : billSubtotal * 0.16;
  const billTotal = isTaxInclusive ? billSubtotal : billSubtotal + billTax;

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-[#f1f5f9] overflow-hidden font-sans">
      {/* Left Side: Order History */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-slate-200/90 overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-slate-200/90 px-5 sm:px-6 flex items-center justify-between bg-white shadow-2xs shrink-0">
          <div className="flex items-center gap-3.5">
            <button onClick={onBack} className="p-2 hover:bg-slate-100 text-slate-600 rounded-xl transition-colors cursor-pointer">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="font-black text-base sm:text-lg text-slate-900 flex items-center gap-2">
                Table {tableNumber}
                {paidSaleInfo ? (
                  <span className="text-[10px] font-black uppercase px-2.5 py-0.5 bg-emerald-600 text-white rounded-full">
                    PAID
                  </span>
                ) : activeSession ? (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
                    Occupied
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                    Available
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                <Clock className="w-3 h-3" />{" "}
                {activeSession
                  ? `Active since ${new Date(activeSession.opened_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : "No active session"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-100 border border-slate-200/80 rounded-xl p-1 mr-1">
              <button
                onClick={() => setViewMode("history")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  viewMode === "history"
                    ? "bg-white shadow-2xs text-slate-900"
                    : "text-slate-500 hover:text-slate-800",
                )}
              >
                History
              </button>
              <button
                onClick={() => setViewMode("menu")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  viewMode === "menu"
                    ? "bg-white shadow-2xs text-slate-900"
                    : "text-slate-500 hover:text-slate-800",
                )}
              >
                Menu
              </button>
            </div>
            <button
              onClick={() => setShowSplit(true)}
              className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Split Bill
            </button>
          </div>
        </header>

        {/* Main Content Area: History or Menu */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {viewMode === "history" ? (
            !activeSession ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-500">
                <div className="max-w-md bg-card/40 border backdrop-blur-md rounded-3xl p-8 shadow-elevated space-y-6">
                  <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto shadow-glow">
                    <UtensilsCrossed className="w-8 h-8" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-extrabold text-xl">Table {tableNumber} is Available</h3>
                    <p className="text-sm text-muted-foreground px-4">
                      Start a dining session to open this table for guests, set up order tickets, and send requests directly to the kitchen and bar.
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      try {
                        await createDiningSession.mutateAsync({ tableNumber });
                      } catch (err) {
                        console.error("Failed to start session:", err);
                      }
                    }}
                    disabled={createDiningSession.isPending}
                    className="w-full py-4 bg-primary text-primary-foreground font-bold rounded-2xl shadow-glow hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                  >
                    {createDiningSession.isPending ? "Starting Session..." : "Start Dining Session"}
                  </button>
                  <button
                    onClick={() => setViewMode("menu")}
                    className="w-full py-3 bg-secondary text-secondary-foreground font-semibold rounded-2xl hover:opacity-90 transition-opacity"
                  >
                    Browse Menu & Order
                  </button>
                </div>
              </div>
            ) : orderHistory.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-500 text-muted-foreground opacity-60">
                <ChefHat className="w-16 h-16 mb-4" />
                <h3 className="font-bold text-lg">Session Started</h3>
                <p className="text-sm max-w-xs mt-1">
                  Table {tableNumber} is open. Add items from the menu to send your first round to the kitchen!
                </p>
                <button
                  onClick={() => setViewMode("menu")}
                  className="mt-6 px-6 py-2.5 bg-primary text-primary-foreground font-bold rounded-xl shadow-soft hover:opacity-90 transition-opacity"
                >
                  Open Menu
                </button>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-6 space-y-8 animate-in fade-in slide-in-from-left-4 duration-500">
                {rounds.map((roundNum) => (
                  <div key={roundNum} className="space-y-4">
                    <div className="flex items-center gap-4">
                      <h3 className="font-bold text-sm uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                        Round {roundNum}
                      </h3>
                      <div className="h-px bg-border flex-1" />
                    </div>
                    <div className="space-y-1">
                      {orderHistory
                        .filter((item) => item.round === roundNum)
                        .map((item) => (
                          <div
                            key={item.id}
                            className="group flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors"
                          >
                            <div className="flex items-center gap-4">
                              <div
                                className={cn(
                                  "w-10 h-10 rounded-lg flex items-center justify-center",
                                  item.station === "kitchen"
                                    ? "bg-orange-500/10 text-orange-500"
                                    : "bg-blue-500/10 text-blue-500",
                                )}
                              >
                                {item.station === "kitchen" ? (
                                  <ChefHat className="w-5 h-5" />
                                ) : (
                                  <Beer className="w-5 h-5" />
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-sm">{item.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {item.quantity} × Ksh {item.price.toLocaleString()}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <span
                                className={cn(
                                  "text-[10px] font-bold uppercase tracking-tighter px-2 py-0.5 rounded-full border",
                                  item.status === "served"
                                    ? "bg-success/10 text-success border-success/20"
                                    : "bg-warning/10 text-warning border-warning/20",
                                )}
                              >
                                {item.status}
                              </span>
                              <p className="font-bold text-sm w-24 text-right">
                                Ksh {(item.price * item.quantity).toLocaleString()}
                              </p>
                              <button
                                onClick={() => handleVoidItem(item.id)}
                                className="p-1 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-lg transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="flex-1 overflow-hidden animate-in fade-in slide-in-from-right-4 duration-500">
              <MenuGrid onAddItem={handleAddItem} />
            </div>
          )}
        </div>
      </div>

      {/* Right Side: Current Draft & Actions */}
      <div className="w-full lg:w-96 flex flex-col bg-white shadow-sm z-10">
        <div className="h-16 border-b border-slate-100 px-6 flex items-center bg-slate-50/50">
          <h3 className="font-black text-sm text-slate-900">Current Order</h3>
          <span className="ml-auto bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-bold px-2.5 py-0.5 rounded-lg">
            {draftItems.length} items
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {draftItems.length > 0 ? (
            draftItems.map((item) => (
              <div
                key={item.id}
                className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 space-y-3 animate-in slide-in-from-right-4"
              >
                <div className="flex justify-between items-start gap-2">
                  <p className="font-bold text-xs text-slate-900">{item.name}</p>
                  <button
                    onClick={() => handleRemoveDraft(item.id)}
                    className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftItems((prev) =>
                          prev
                            .map((d) => (d.id === item.id ? { ...d, quantity: d.quantity - 1 } : d))
                            .filter((d) => d.quantity > 0)
                        )
                      }
                      className="p-1 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5 text-slate-600" />
                    </button>
                    <span className="font-black text-xs text-slate-900 tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftItems((prev) =>
                          prev.map((d) => (d.id === item.id ? { ...d, quantity: d.quantity + 1 } : d))
                        )
                      }
                      className="p-1 hover:bg-indigo-50 rounded-lg transition-colors text-indigo-600 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-black text-xs text-slate-900 tabular-nums">
                    KES {(item.selling_price * item.quantity).toLocaleString()}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <div className="size-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
                <Plus className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-xs font-semibold text-center px-8">
                No items in draft. Add from the menu to send to kitchen.
              </p>
            </div>
          )}
        </div>

        <div className="p-5 bg-slate-50/80 border-t border-slate-100 space-y-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 font-medium">Order Total</span>
              <span className="font-bold text-slate-800 tabular-nums">KES {subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 font-medium">Draft Items</span>
              <span className="font-bold text-indigo-600 tabular-nums">
                + KES {draftTotal.toLocaleString()}
              </span>
            </div>
            <div className="h-px bg-slate-200/80 my-2" />
            <div className="flex justify-between items-baseline">
              <span className="font-black text-sm text-slate-900">Total Bill</span>
              <span className="text-2xl font-black text-slate-900 tabular-nums">
                KES {(subtotal + draftTotal).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleSendToKitchen}
              disabled={draftItems.length === 0}
              className={cn(
                "col-span-2 py-3.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer",
                draftItems.length > 0
                  ? "bg-slate-900 hover:bg-slate-800 text-white shadow-sm"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed",
              )}
            >
              <Send className="w-4 h-4" />
              Send to Kitchen
            </button>
            <button
              onClick={() => billRef.current && printElement(billRef.current)}
              className="py-3 bg-white border border-slate-200 rounded-2xl font-bold text-xs text-slate-700 flex items-center justify-center gap-1.5 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-slate-500" />
              Print Bill
            </button>
            <button
              onClick={() => setShowCheckout(true)}
              className="py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              Checkout
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showCheckout && (
        <CheckoutModal
          total={subtotal + draftTotal}
          tableNumber={tableNumber}
          onClose={() => {
            if (paidSaleInfo || checkoutSession.isSuccess) {
              setShowCheckout(false);
              onBack(); // Return to map only on success
            } else {
              setShowCheckout(false);
            }
          }}
          onPrintBill={() => {
            if (billRef.current) {
              printElement(billRef.current);
            }
          }}
          onConfirm={async (method, amountPaid) => {
            if (!activeSession) return;
            const totalDue = subtotal + draftTotal;
            const res = await checkoutSession.mutateAsync({
              sessionId: activeSession.id,
              paymentData: {
                payment_method: method,
                amount_paid: amountPaid,
                discount_percentage: 0,
                tax_percentage: 0,
              },
            });
            const saleNumber = res?.sale_number || `BN-${activeSession.session_number?.slice(-6) || Date.now().toString().slice(-6)}`;
            setPaidSaleInfo({
              saleNumber,
              paymentMethod: method.toUpperCase(),
              amountPaid,
              changeAmount: Math.max(0, amountPaid - totalDue),
            });
            return { sale_number: saleNumber };
          }}
        />
      )}

      {showSplit && (
        <SplitBillModal
          total={subtotal + draftTotal}
          items={[...orderHistory, ...draftItems]}
          onClose={() => setShowSplit(false)}
          onConfirm={() => setShowSplit(false)}
        />
      )}

      {showManagerPin && (
        <PinPad
          title="Manager Override"
          description="A Manager PIN is required to void this item."
          correctPin={MANAGER_PIN}
          onSuccess={confirmVoidItem}
          onCancel={() => {
            setShowManagerPin(false);
            setPendingAction(null);
          }}
        />
      )}

      {/* Hidden Templates for Printing */}
      <div className="hidden">
        <BillTemplate
          ref={billRef}
          businessName={company?.name}
          address={company?.primary_address}
          phone={company?.phone_number}
          kraPin={company?.tax_id}
          logoUrl={company?.logo}
          tableNumber={tableNumber}
          waiterName={activeSession?.waiter_name || "Floor Staff"}
          staffName={activeSession?.waiter_name || "Floor Staff"}
          billNumber={paidSaleInfo?.saleNumber || `TBL-${tableNumber}-${activeSession?.session_number?.slice(-4) || "00"}`}
          paymentStatus={paidSaleInfo ? "PAID" : "UNPAID"}
          paymentMethod={paidSaleInfo?.paymentMethod}
          amountPaid={paidSaleInfo?.amountPaid}
          changeAmount={paidSaleInfo?.changeAmount}
          items={[...orderHistory, ...draftItems].map((item) => ({
            name: item.name,
            quantity: item.quantity,
            price: item.price,
          }))}
          subtotal={billSubtotal}
          tax={billTax}
          total={billTotal}
        />
        <KOTTemplate
          ref={kotRef}
          tableNumber={tableNumber}
          waiterName={activeSession?.waiter_name || "Floor Staff"}
          orderType="Dine In"
          round={Math.max(...orderHistory.map((h) => h.round), 0) + 1}
          items={draftItems.map((d) => ({ name: d.name, quantity: d.quantity }))}
        />
      </div>
    </div>
  );
};
