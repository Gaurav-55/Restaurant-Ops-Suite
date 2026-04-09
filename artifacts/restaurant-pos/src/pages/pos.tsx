import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListMenuItems, useCreateOrder, getListMenuItemsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Minus, Trash2, Printer, CheckCircle2, ShoppingBag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { MenuItem } from "@workspace/api-client-react";

interface CartItem extends MenuItem {
  cartQuantity: number;
}

export default function POS() {
  const { data: menuItems = [] } = useListMenuItems();
  const createOrder = useCreateOrder();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [category, setCategory] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<number, CartItem>>({});
  const [paymentMode, setPaymentMode] = useState<string>("UPI");
  const [lastOrder, setLastOrder] = useState<any>(null);

  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      const matchCategory = category === "All" || item.category === category;
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
      return matchCategory && matchSearch && item.isAvailable;
    });
  }, [menuItems, category, search]);

  const cartItems = Object.values(cart);
  const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.cartQuantity), 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev[item.id];
      if (existing) {
        return { ...prev, [item.id]: { ...existing, cartQuantity: existing.cartQuantity + 1 } };
      }
      return { ...prev, [item.id]: { ...item, cartQuantity: 1 } };
    });
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart(prev => {
      const existing = prev[id];
      if (!existing) return prev;
      
      const newQty = existing.cartQuantity + delta;
      if (newQty <= 0) {
        const { [id]: _, ...rest } = prev;
        return rest;
      }
      
      return { ...prev, [id]: { ...existing, cartQuantity: newQty } };
    });
  };

  const clearCart = () => {
    setCart({});
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) return;

    createOrder.mutate({
      data: {
        items: cartItems.map(item => ({
          menuItemId: item.id,
          quantity: item.cartQuantity
        })),
        paymentMode
      }
    }, {
      onSuccess: (order) => {
        toast({
          title: "Order Placed Successfully",
          description: `Order #${order.orderNumber} placed via ${paymentMode}.`,
        });
        setLastOrder(order);
        clearCart();
        // Invalidate dashboard and orders
        queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      },
      onError: (err) => {
        toast({
          title: "Failed to place order",
          description: String(err),
          variant: "destructive",
        });
      }
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-64px)] md:h-screen w-full relative">
      
      {/* Left Panel: Menu */}
      <div className="flex-1 flex flex-col min-h-0 bg-gray-50 dark:bg-background border-r no-print">
        <div className="p-4 bg-card border-b space-y-4">
          <div className="flex items-center gap-4">
            <Input 
              placeholder="Search menu..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-md bg-background"
            />
          </div>
          <Tabs value={category} onValueChange={setCategory}>
            <TabsList className="bg-muted">
              <TabsTrigger value="All">All</TabsTrigger>
              <TabsTrigger value="Veg">Veg</TabsTrigger>
              <TabsTrigger value="Non-Veg">Non-Veg</TabsTrigger>
              <TabsTrigger value="Beverages">Beverages</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        
        <ScrollArea className="flex-1 p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-24 md:pb-4">
            {filteredItems.map(item => (
              <Card 
                key={item.id} 
                className="cursor-pointer hover:border-primary transition-colors hover:shadow-md border-transparent overflow-hidden"
                onClick={() => addToCart(item)}
              >
                <div className="h-24 bg-muted flex items-center justify-center relative">
                  {/* Category Indicator */}
                  <div className={`absolute top-2 right-2 w-4 h-4 border-2 flex items-center justify-center ${item.category === 'Veg' ? 'border-green-600' : item.category === 'Non-Veg' ? 'border-red-600' : 'border-blue-600'}`}>
                    <div className={`w-2 h-2 rounded-full ${item.category === 'Veg' ? 'bg-green-600' : item.category === 'Non-Veg' ? 'bg-red-600' : 'bg-blue-600'}`} />
                  </div>
                  <span className="text-4xl font-bold text-muted-foreground/20 uppercase">
                    {item.name.substring(0, 2)}
                  </span>
                </div>
                <div className="p-3">
                  <div className="font-semibold text-sm line-clamp-2 min-h-[40px]">{item.name}</div>
                  <div className="text-primary font-bold mt-1">₹{item.price}</div>
                </div>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Right Panel: Cart */}
      <div className="w-full md:w-96 flex flex-col bg-card shadow-xl z-20 h-[50vh] md:h-full border-t md:border-t-0 fixed md:relative bottom-0 md:bottom-auto no-print transition-transform duration-300 translate-y-0">
        
        {lastOrder ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">Order Placed!</h3>
              <p className="text-muted-foreground mt-1">Order #{lastOrder.orderNumber}</p>
            </div>
            <div className="space-y-3 w-full">
              <Button className="w-full h-12" onClick={handlePrint}>
                <Printer className="mr-2 h-5 w-5" />
                Print Bill
              </Button>
              <Button variant="outline" className="w-full h-12" onClick={() => setLastOrder(null)}>
                New Order
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="p-4 border-b bg-card flex justify-between items-center">
              <h2 className="text-lg font-bold">Current Order</h2>
              {cartItems.length > 0 && (
                <Button variant="ghost" size="sm" onClick={clearCart} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                  <Trash2 className="w-4 h-4 mr-2" /> Clear
                </Button>
              )}
            </div>

            <ScrollArea className="flex-1 p-4 bg-muted/20">
              {cartItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-2">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                    <ShoppingBag className="w-8 h-8 opacity-20" />
                  </div>
                  <p>Cart is empty</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cartItems.map(item => (
                    <div key={item.id} className="flex gap-3 bg-card p-3 rounded-lg border shadow-sm">
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm truncate">{item.name}</div>
                        <div className="text-muted-foreground text-sm font-medium">₹{item.price}</div>
                      </div>
                      <div className="flex flex-col items-end justify-between">
                        <div className="font-bold text-sm mb-2">₹{(item.price * item.cartQuantity).toFixed(2)}</div>
                        <div className="flex items-center gap-2 bg-muted rounded-md p-1">
                          <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-background rounded shadow-sm text-foreground">
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-sm font-bold w-4 text-center">{item.cartQuantity}</span>
                          <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-background rounded shadow-sm text-foreground">
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            <div className="bg-card border-t p-4 space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Tax (5%)</span>
                  <span>₹{tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-xl pt-2 border-t">
                  <span>Total</span>
                  <span className="text-primary">₹{total.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {["Cash", "UPI", "Card"].map(mode => (
                    <Button
                      key={mode}
                      type="button"
                      variant={paymentMode === mode ? "default" : "outline"}
                      onClick={() => setPaymentMode(mode)}
                      className={paymentMode === mode ? "bg-primary text-primary-foreground font-bold" : "font-medium"}
                    >
                      {mode}
                    </Button>
                  ))}
                </div>
                <Button 
                  className="w-full h-14 text-lg font-bold shadow-lg" 
                  size="lg"
                  disabled={cartItems.length === 0 || createOrder.isPending}
                  onClick={handleCheckout}
                >
                  {createOrder.isPending ? "Processing..." : `Charge ₹${total.toFixed(2)}`}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Print Receipt Layout (Hidden visually, visible on print) */}
      <div id="print-receipt" className="hidden">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold">RestaurantOS</h1>
          <p className="text-sm text-gray-500">Pune, India</p>
          <div className="mt-4 text-sm border-b pb-2">
            <p>Order: #{lastOrder?.orderNumber || "---"}</p>
            <p>Date: {lastOrder?.createdAt ? new Date(lastOrder.createdAt).toLocaleString() : new Date().toLocaleString()}</p>
            <p>Payment: {lastOrder?.paymentMode || paymentMode}</p>
          </div>
        </div>

        <table className="w-full text-sm mb-4">
          <thead>
            <tr className="border-b">
              <th className="text-left py-2">Item</th>
              <th className="text-center py-2">Qty</th>
              <th className="text-right py-2">Amount</th>
            </tr>
          </thead>
          <tbody>
            {(lastOrder?.items || cartItems).map((item: any, i: number) => (
              <tr key={i}>
                <td className="py-2">{item.menuItemName || item.name}</td>
                <td className="text-center py-2">{item.quantity || item.cartQuantity}</td>
                <td className="text-right py-2">₹{(item.subtotal || (item.price * item.cartQuantity)).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t pt-2 text-sm space-y-1">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{(lastOrder?.subtotal || subtotal).toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax (5%)</span>
            <span>₹{(lastOrder?.tax || tax).toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-bold text-base mt-2 pt-2 border-t">
            <span>Total</span>
            <span>₹{(lastOrder?.total || total).toFixed(2)}</span>
          </div>
        </div>

        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Thank you for your visit!</p>
          <p>Please come again.</p>
        </div>
      </div>
    </div>
  );
}
