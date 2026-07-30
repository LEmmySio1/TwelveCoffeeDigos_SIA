import { useState, useEffect } from "react";
import { DollarSign, TrendingUp, ShoppingBag, Calendar, XCircle, Filter, Search, Printer } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getOrders, getTodayOrders, Order } from "@/lib/storage";
import { format, isToday, isYesterday, startOfWeek, endOfWeek } from "date-fns";
import { OrderReceipt } from "@/components/receipt/OrderReceipt";

type DateFilter = "all" | "today" | "yesterday" | "this-week" | "custom";

const Finance = () => {
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [todayOrders, setTodayOrders] = useState<Order[]>([]);
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [customDate, setCustomDate] = useState<Date | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  useEffect(() => {
    setAllOrders(getOrders());
    setTodayOrders(getTodayOrders());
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

  // Filter orders based on date and search
  const filteredOrders = allOrders
    .filter(filterByDate)
    .filter(order =>
      order.employee.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.drink.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Only count non-cancelled orders for revenue
  const validOrders = filteredOrders.filter(o => o.status !== "cancelled");
  const validTodayOrders = todayOrders.filter(o => o.status !== "cancelled");

  const totalRevenue = validOrders.reduce((sum, o) => sum + o.price, 0);
  const todaySales = validTodayOrders.reduce((sum, o) => sum + o.price, 0);
  const totalOrders = validOrders.length;
  const todayOrderCount = validTodayOrders.length;
  const cancelledCount = filteredOrders.filter(o => o.status === "cancelled").length;

  // Group sales by employee
  const employeeSales = validOrders.reduce((acc, order) => {
    const existing = acc.find(e => e.employee === order.employee);
    if (existing) {
      existing.orders += 1;
      existing.revenue += order.price;
    } else {
      acc.push({ employee: order.employee, orders: 1, revenue: order.price });
    }
    return acc;
  }, [] as { employee: string; orders: number; revenue: number }[]);

  const formatTimestamp = (timestamp: string) => {
    try {
      return format(new Date(timestamp), "MMM dd, HH:mm");
    } catch {
      return timestamp;
    }
  };

  const getStatusBadge = (status: Order["status"]) => {
    switch (status) {
      case "in-progress":
        return <Badge className="bg-warning/20 text-warning border-warning/30 text-xs">In Progress</Badge>;
      case "served":
        return <Badge className="bg-success/20 text-success border-success/30 text-xs">Served</Badge>;
      case "cancelled":
        return <Badge className="bg-destructive/20 text-destructive border-destructive/30 text-xs">Cancelled</Badge>;
    }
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
            .logo { width: 64px; height: 64px; border-radius: 50%; margin: 0 auto 0.5rem; display: block; }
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
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <DollarSign size={20} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-semibold">₱{totalRevenue.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10">
                <TrendingUp size={20} className="text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Today's Sales</p>
                <p className="text-2xl font-semibold">₱{todaySales.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <ShoppingBag size={20} className="text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Orders</p>
                <p className="text-2xl font-semibold">{totalOrders}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <Calendar size={20} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Today's Orders</p>
                <p className="text-2xl font-semibold">{todayOrderCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <XCircle size={20} className="text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Cancelled</p>
                <p className="text-2xl font-semibold">{cancelledCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Employee Sales Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Employee Sales Summary</CardTitle>
        </CardHeader>
        <CardContent>
          {employeeSales.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No sales data available.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              {employeeSales
                .sort((a, b) => b.revenue - a.revenue)
                .map((emp) => (
                  <Card key={emp.employee} className="border-l-4 border-l-primary">
                    <CardContent className="pt-4">
                      <p className="font-semibold text-lg">{emp.employee}</p>
                      <div className="flex justify-between text-sm text-muted-foreground mt-2">
                        <span>{emp.orders} orders</span>
                        <span className="font-semibold text-foreground">₱{emp.revenue.toLocaleString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sales Table with Filters */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-4">
          <CardTitle>Sales Log</CardTitle>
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
                        <CalendarComponent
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
                placeholder="Search by employee or drink..."
                className="pl-10 bg-secondary border-0"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredOrders.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No sales found for the selected filters.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Drink</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Receipt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id} className={order.status === "cancelled" ? "opacity-60" : ""}>
                    <TableCell className="text-muted-foreground">
                      {formatTimestamp(order.timestamp)}
                    </TableCell>
                    <TableCell>{getStatusBadge(order.status)}</TableCell>
                    <TableCell className="font-medium">{order.employee}</TableCell>
                    <TableCell>{order.drink}</TableCell>
                    <TableCell>{order.qty}</TableCell>
                    <TableCell className={`text-right font-medium ${order.status === "cancelled" ? "line-through" : ""}`}>
                      ₱{order.price.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handlePrintReceipt(order)}
                      >
                        <Printer size={16} />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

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

export default Finance;
