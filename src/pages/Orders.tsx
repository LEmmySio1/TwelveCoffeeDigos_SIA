import { useState, useEffect } from "react";
import { Search, Pencil, Trash2, X, CheckCircle, Clock, XCircle, Filter, RefreshCw, Printer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { getOrders, getInProgressOrders, updateOrder, deleteOrder, cancelOrder as cancelOrderFn, serveOrder, addAuditLog, Order, DRINK_PRICES, SIZE_MODIFIERS } from "@/lib/storage";
import { format, isToday, isYesterday, startOfWeek, endOfWeek, subDays } from "date-fns";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { OrderReceipt } from "@/components/receipt/OrderReceipt";

type DateFilter = "all" | "today" | "yesterday" | "this-week" | "custom";

const Orders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [inProgressOrders, setInProgressOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [customDate, setCustomDate] = useState<Date | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Edit state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editOrder, setEditOrder] = useState<Order | null>(null);
  const [editQty, setEditQty] = useState(1);
  const [editSize, setEditSize] = useState("12");
  const [editNotes, setEditNotes] = useState("");

  // Cancel state
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelOrder, setCancelOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  // Delete state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteOrderTarget, setDeleteOrderTarget] = useState<Order | null>(null);

  // Receipt state
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const isAdmin = user?.role === "admin";

  const loadOrders = () => {
    const allOrders = getOrders().sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    setOrders(allOrders);
    setInProgressOrders(getInProgressOrders().sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    ));
  };

  useEffect(() => {
    loadOrders();
    // Auto-refresh in-progress orders every 30 seconds
    const interval = setInterval(loadOrders, 30000);
    return () => clearInterval(interval);
  }, []);

  const filterByDate = (order: Order) => {
    const orderDate = new Date(order.timestamp);
    switch (dateFilter) {
      case "today":
        return isToday(orderDate);
      case "yesterday":
        return isYesterday(orderDate);
      case "this-week":
        const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
        const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });
        return orderDate >= weekStart && orderDate <= weekEnd;
      case "custom":
        if (!customDate) return true;
        return order.timestamp.startsWith(format(customDate, "yyyy-MM-dd"));
      default:
        return true;
    }
  };

  const filteredOrders = orders
    .filter(order =>
      order.employee.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.drink.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .filter(filterByDate)
    .filter(order => {
      if (activeTab === "in-progress") return order.status === "in-progress";
      if (activeTab === "served") return order.status === "served";
      if (activeTab === "cancelled") return order.status === "cancelled";
      return true;
    });

  const formatTimestamp = (timestamp: string) => {
    try {
      return format(new Date(timestamp), "yyyy-MM-dd HH:mm");
    } catch {
      return timestamp;
    }
  };

  const getTimeElapsed = (timestamp: string) => {
    const diff = Date.now() - new Date(timestamp).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m ago`;
  };

  const getStatusBadge = (status: Order["status"]) => {
    switch (status) {
      case "in-progress":
        return <Badge className="bg-warning/20 text-warning border-warning/30">In Progress</Badge>;
      case "served":
        return <Badge className="bg-success/20 text-success border-success/30">Served</Badge>;
      case "cancelled":
        return <Badge className="bg-destructive/20 text-destructive border-destructive/30">Cancelled</Badge>;
    }
  };

  const handleEditClick = (order: Order) => {
    if (order.status !== "in-progress") {
      toast.error("Can only edit in-progress orders");
      return;
    }
    setEditOrder(order);
    setEditQty(order.qty);
    setEditSize(order.size);
    setEditNotes(order.notes || "");
    setEditDialogOpen(true);
  };

  const handleEditSave = () => {
    if (!editOrder) return;
    
    const basePrice = DRINK_PRICES[editOrder.drink] || 100;
    const sizeMod = SIZE_MODIFIERS[editSize] || 0;
    const newPrice = (basePrice + sizeMod) * editQty;

    updateOrder(editOrder.id, {
      qty: editQty,
      size: editSize,
      price: newPrice,
      notes: editNotes || undefined,
    });

    addAuditLog("ORDER_EDITED", user?.username || "Unknown", `Edited order #${editOrder.id.slice(0, 8)}: ${editOrder.drink}`);
    toast.success("Order updated!");
    loadOrders();
    setEditDialogOpen(false);
    setEditOrder(null);
  };

  const handleServe = (order: Order) => {
    serveOrder(order.id);
    toast.success("Order marked as served!");
    loadOrders();
  };

  const handleCancelClick = (order: Order) => {
    if (order.status !== "in-progress") {
      toast.error("Can only cancel in-progress orders");
      return;
    }
    setCancelOrder(order);
    setCancelReason("");
    setCancelDialogOpen(true);
  };

  const handleCancelConfirm = () => {
    if (!cancelOrder || !cancelReason.trim()) {
      toast.error("Please provide a reason for cancellation");
      return;
    }
    
    cancelOrderFn(cancelOrder.id, user?.username || "Unknown", cancelReason);
    addAuditLog("ORDER_CANCELLED", user?.username || "Unknown", `Cancelled order #${cancelOrder.id.slice(0, 8)}: ${cancelOrder.drink}. Reason: ${cancelReason}`);
    toast.success("Order cancelled");
    loadOrders();
    setCancelDialogOpen(false);
    setCancelOrder(null);
  };

  const handleDeleteClick = (order: Order) => {
    if (!isAdmin) {
      toast.error("Only admins can delete orders");
      return;
    }
    setDeleteOrderTarget(order);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!deleteOrderTarget) return;
    
    deleteOrder(deleteOrderTarget.id);
    addAuditLog("ORDER_DELETED", user?.username || "Unknown", `Deleted order #${deleteOrderTarget.id.slice(0, 8)}: ${deleteOrderTarget.drink}`);
    toast.success("Order deleted");
    loadOrders();
    setDeleteDialogOpen(false);
    setDeleteOrderTarget(null);
  };

  const dateFilterLabel = () => {
    switch (dateFilter) {
      case "today": return "Today";
      case "yesterday": return "Yesterday";
      case "this-week": return "This Week";
      case "custom": return customDate ? format(customDate, "MMM dd, yyyy") : "Custom Date";
      default: return "All Dates";
    }
  };

  const handlePrintReceipt = (order: Order) => {
    setReceiptOrder(order);
  };

  const printReceipt = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow || !receiptOrder) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt - ${receiptOrder.id.slice(0, 8)}</title>
          <style>
            body { font-family: 'Courier New', monospace; padding: 20px; }
            .receipt { width: 300px; margin: 0 auto; }
            .text-center { text-align: center; }
            .font-bold { font-weight: bold; }
            .text-lg { font-size: 1.125rem; }
            .text-xs { font-size: 0.75rem; }
            .text-sm { font-size: 0.875rem; }
            .mb-2 { margin-bottom: 0.5rem; }
            .mb-3 { margin-bottom: 0.75rem; }
            .mb-4 { margin-bottom: 1rem; }
            .mt-1 { margin-top: 0.25rem; }
            .my-3 { margin: 0.75rem 0; }
            .space-y-1 > * + * { margin-top: 0.25rem; }
            .space-y-2 > * + * { margin-top: 0.5rem; }
            .flex { display: flex; }
            .justify-between { justify-content: space-between; }
            .border-dashed { border-style: dashed; border-color: #999; border-top-width: 1px; }
            .text-gray-600 { color: #666; }
            .text-red-600 { color: #dc2626; }
            .pl-2 { padding-left: 0.5rem; }
            .italic { font-style: italic; }
            .uppercase { text-transform: uppercase; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          <div class="receipt">
            <div class="text-center mb-4">
              <div class="font-bold text-lg">TWELVE COFFEE</div>
              <div class="text-xs text-gray-600">ROASTERY</div>
            </div>
            <div class="border-dashed my-3"></div>
            <div class="space-y-1 mb-3">
              <div class="flex justify-between"><span>Order #:</span><span class="font-bold">${receiptOrder.id.slice(0, 8).toUpperCase()}</span></div>
              <div class="flex justify-between"><span>Date:</span><span>${format(new Date(receiptOrder.timestamp), "MMM dd, yyyy HH:mm:ss")}</span></div>
              <div class="flex justify-between"><span>Cashier:</span><span>${receiptOrder.employee}</span></div>
              <div class="flex justify-between"><span>Status:</span><span class="uppercase">${receiptOrder.status}</span></div>
            </div>
            <div class="border-dashed my-3"></div>
            <div class="space-y-2 mb-3">
              <div class="flex justify-between font-bold"><span>Item</span><span>Amount</span></div>
              <div class="text-xs">${receiptOrder.drink}</div>
              <div class="flex justify-between pl-2"><span>${receiptOrder.size}oz × ${receiptOrder.qty}</span><span>₱${receiptOrder.price.toLocaleString()}</span></div>
            </div>
            <div class="border-dashed my-3"></div>
            <div class="flex justify-between font-bold mb-3"><span>TOTAL</span><span>₱${receiptOrder.price.toLocaleString()}</span></div>
            ${receiptOrder.notes ? `<div class="border-dashed my-3"></div><div class="text-xs"><div class="font-bold">Notes:</div><div class="italic">${receiptOrder.notes}</div></div>` : ''}
            ${receiptOrder.status === "cancelled" && receiptOrder.cancelReason ? `<div class="border-dashed my-3"></div><div class="text-xs text-red-600"><div class="font-bold">CANCELLED</div><div>By: ${receiptOrder.cancelledBy}</div><div>Reason: ${receiptOrder.cancelReason}</div></div>` : ''}
            <div class="border-dashed my-3"></div>
            <div class="text-center text-xs text-gray-600">
              <div>Thank you for your order!</div>
              <div class="mt-1">☕ Twelve Coffee Roastery ☕</div>
            </div>
          </div>
          <script>window.onload = function() { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
    setReceiptOrder(null);
  };

  return (
    <div className="space-y-6">
      {/* In-Progress Orders Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Clock className="text-warning" size={20} />
            In-Progress Orders
            <Badge variant="secondary">{inProgressOrders.length}</Badge>
          </CardTitle>
          <Button variant="outline" size="sm" onClick={loadOrders} className="gap-2">
            <RefreshCw size={14} />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {inProgressOrders.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              No orders in progress
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {inProgressOrders.map((order) => (
                <Card key={order.id} className={cn(
                  "relative border-l-4 border-l-warning",
                  new Date().getTime() - new Date(order.timestamp).getTime() > 600000 && "border-l-destructive"
                )}>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-semibold">{order.drink}</p>
                        <p className="text-sm text-muted-foreground">
                          {order.size}oz × {order.qty} • ₱{order.price}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {getTimeElapsed(order.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm mb-2">By: <span className="font-medium">{order.employee}</span></p>
                    {order.notes && (
                      <p className="text-sm text-muted-foreground italic mb-3">"{order.notes}"</p>
                    )}
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 gap-1" onClick={() => handleServe(order)}>
                        <CheckCircle size={14} /> Serve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleEditClick(order)}>
                        <Pencil size={14} />
                      </Button>
                      <Button size="sm" variant="outline" className="text-destructive" onClick={() => handleCancelClick(order)}>
                        <X size={14} />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Logs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-4">
          <CardTitle className="flex items-center gap-2">
            📋 Orders Log
          </CardTitle>
          <div className="flex items-center gap-3 flex-wrap">
            {/* Date Filter */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Filter size={14} />
                  {dateFilterLabel()}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-3" align="end">
                <div className="space-y-2">
                  <Button variant={dateFilter === "all" ? "default" : "ghost"} className="w-full justify-start" onClick={() => { setDateFilter("all"); setCustomDate(undefined); }}>
                    All Dates
                  </Button>
                  <Button variant={dateFilter === "today" ? "default" : "ghost"} className="w-full justify-start" onClick={() => setDateFilter("today")}>
                    Today
                  </Button>
                  <Button variant={dateFilter === "yesterday" ? "default" : "ghost"} className="w-full justify-start" onClick={() => setDateFilter("yesterday")}>
                    Yesterday
                  </Button>
                  <Button variant={dateFilter === "this-week" ? "default" : "ghost"} className="w-full justify-start" onClick={() => setDateFilter("this-week")}>
                    This Week
                  </Button>
                  <div className="pt-2 border-t">
                    <p className="text-sm font-medium mb-2">Custom Date</p>
                    <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full">
                          {customDate ? format(customDate, "MMM dd, yyyy") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={customDate}
                          onSelect={(date) => {
                            setCustomDate(date);
                            setDateFilter("custom");
                            setCalendarOpen(false);
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder="Search orders..."
                className="pl-10 bg-secondary border-0"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="in-progress" className="gap-1">
                <Clock size={14} /> In Progress
              </TabsTrigger>
              <TabsTrigger value="served" className="gap-1">
                <CheckCircle size={14} /> Served
              </TabsTrigger>
              <TabsTrigger value="cancelled" className="gap-1">
                <XCircle size={14} /> Cancelled
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {filteredOrders.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No orders found.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">Employee</TableHead>
                  <TableHead className="font-semibold">Drink</TableHead>
                  <TableHead className="font-semibold">Size</TableHead>
                  <TableHead className="font-semibold">Qty</TableHead>
                  <TableHead className="font-semibold">Price</TableHead>
                  <TableHead className="font-semibold">Notes</TableHead>
                  <TableHead className="font-semibold">Timestamp</TableHead>
                  <TableHead className="font-semibold">Receipt</TableHead>
                  {isAdmin && <TableHead className="font-semibold text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id} className={cn(
                    order.status === "cancelled" && "opacity-60"
                  )}>
                    <TableCell>{getStatusBadge(order.status)}</TableCell>
                    <TableCell className="font-medium">{order.employee}</TableCell>
                    <TableCell>{order.drink}</TableCell>
                    <TableCell>{order.size}oz</TableCell>
                    <TableCell>{order.qty}</TableCell>
                    <TableCell className="font-medium">₱{order.price.toLocaleString()}</TableCell>
                    <TableCell className="max-w-32 truncate text-muted-foreground">
                      {order.notes || "-"}
                      {order.cancelReason && (
                        <span className="text-destructive block text-xs">
                          Cancelled: {order.cancelReason}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatTimestamp(order.timestamp)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handlePrintReceipt(order)}
                        title="Print Receipt"
                      >
                        <Printer size={16} />
                      </Button>
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {order.status === "in-progress" && (
                            <>
                              <Button variant="ghost" size="icon" onClick={() => handleServe(order)}>
                                <CheckCircle size={16} className="text-success" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleEditClick(order)}>
                                <Pencil size={16} />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleCancelClick(order)}>
                                <X size={16} className="text-warning" />
                              </Button>
                            </>
                          )}
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(order)}>
                            <Trash2 size={16} className="text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Order Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Order</DialogTitle>
            <DialogDescription>
              Update order for {editOrder?.drink}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min="1"
                  value={editQty}
                  onChange={(e) => setEditQty(Math.max(1, parseInt(e.target.value) || 1))}
                />
              </div>
              <div className="space-y-2">
                <Label>Size</Label>
                <Select value={editSize} onValueChange={setEditSize}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12 oz</SelectItem>
                    <SelectItem value="16">16 oz (+₱20)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                placeholder="e.g., Less sugar, Extra ice..."
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
              />
            </div>
            <Button className="w-full" onClick={handleEditSave}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cancel Order Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Order?</AlertDialogTitle>
            <AlertDialogDescription>
              Cancelling "{cancelOrder?.drink}" for {cancelOrder?.employee}. Please provide a reason.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Reason for cancellation (required)..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Order</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelConfirm} className="bg-warning text-warning-foreground hover:bg-warning/90">
              Cancel Order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Order Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Order?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete order #{deleteOrderTarget?.id.slice(0, 8)}. This action cannot be undone and will be logged in the audit trail.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Receipt Preview Dialog */}
      <Dialog open={!!receiptOrder} onOpenChange={() => setReceiptOrder(null)}>
        <DialogContent className="max-w-fit">
          <DialogHeader>
            <DialogTitle>Receipt Preview</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4">
            {receiptOrder && <OrderReceipt order={receiptOrder} />}
            <Button onClick={printReceipt} className="gap-2">
              <Printer size={16} />
              Print Receipt
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Orders;
