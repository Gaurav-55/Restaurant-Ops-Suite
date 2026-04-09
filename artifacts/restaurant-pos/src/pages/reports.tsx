import { useState } from "react";
import { useGetDailyReport, useGetItemReport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { format } from "date-fns";

export default function Reports() {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const { data: dailyReport, isLoading: isDailyLoading } = useGetDailyReport({ date });
  const { data: itemReport = [], isLoading: isItemLoading } = useGetItemReport(); // Default shows past week

  const COLORS = ['#f59e0b', '#0ea5e9', '#10b981']; // Payment Mode Colors

  const paymentData = dailyReport ? [
    { name: 'Cash', value: dailyReport.cashSales },
    { name: 'UPI', value: dailyReport.upiSales },
    { name: 'Card', value: dailyReport.cardSales },
  ].filter(d => d.value > 0) : [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Reports & Analytics</h2>
        <p className="text-muted-foreground">Deep dive into your business metrics.</p>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold">Daily Report</h3>
          <Input 
            type="date" 
            className="w-40" 
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        {isDailyLoading ? (
          <div className="h-64 flex items-center justify-center border rounded-lg bg-card">
            <p className="text-muted-foreground animate-pulse">Loading report...</p>
          </div>
        ) : dailyReport ? (
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="col-span-1 md:col-span-2">
              <CardHeader>
                <CardTitle>Sales Overview - {format(new Date(dailyReport.date), "PPP")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Total Revenue</p>
                    <p className="text-3xl font-bold text-primary">₹{dailyReport.totalSales.toFixed(2)}</p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Total Orders</p>
                    <p className="text-3xl font-bold">{dailyReport.totalOrders}</p>
                  </div>
                </div>

                <h4 className="font-semibold mb-3">Order History</h4>
                <div className="border rounded-md overflow-hidden max-h-64 overflow-y-auto">
                  <Table>
                    <TableHeader className="bg-muted/50 sticky top-0">
                      <TableRow>
                        <TableHead>Order #</TableHead>
                        <TableHead>Time</TableHead>
                        <TableHead>Mode</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dailyReport.orders.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">No orders on this date</TableCell>
                        </TableRow>
                      ) : (
                        dailyReport.orders.map(order => (
                          <TableRow key={order.id}>
                            <TableCell className="font-medium">{order.orderNumber}</TableCell>
                            <TableCell>{format(new Date(order.createdAt), "h:mm a")}</TableCell>
                            <TableCell>{order.paymentMode}</TableCell>
                            <TableCell className="text-right font-bold">₹{order.total.toFixed(2)}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            <Card className="col-span-1">
              <CardHeader>
                <CardTitle>Payment Breakup</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center">
                {paymentData.length > 0 ? (
                  <>
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={paymentData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {paymentData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: number) => `₹${value.toFixed(2)}`} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="w-full space-y-2 mt-4">
                      {paymentData.map((data, idx) => (
                        <div key={data.name} className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                            <span>{data.name}</span>
                          </div>
                          <span className="font-bold">₹{data.value.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-muted-foreground py-10">No payment data</p>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          <p>No data available</p>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-bold mt-8">Item Performance (Last 7 Days)</h3>
        
        <Card>
          <CardHeader>
            <CardTitle>Top Selling Items by Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {isItemLoading ? (
              <div className="h-64 flex items-center justify-center">
                <p className="text-muted-foreground animate-pulse">Loading item data...</p>
              </div>
            ) : itemReport.length > 0 ? (
              <div className="h-80 w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={itemReport.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 12 }}
                      tickMargin={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) => `₹${value}`}
                    />
                    <Tooltip 
                      cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number, name: string) => [
                        name === 'revenue' ? `₹${value.toFixed(2)}` : value, 
                        name === 'revenue' ? 'Revenue' : 'Quantity'
                      ]}
                    />
                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-10">No item sales data available</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
