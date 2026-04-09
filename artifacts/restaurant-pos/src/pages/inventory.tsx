import { useState } from "react";
import { useListInventory, useCreateInventoryItem, useUpdateInventoryItem, useDeleteInventoryItem } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { Edit2, Trash2, Plus, AlertTriangle, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { InventoryItem } from "@workspace/api-client-react";
import { format } from "date-fns";

export default function Inventory() {
  const { data: inventory = [], isLoading } = useListInventory();
  const createItem = useCreateInventoryItem();
  const updateItem = useUpdateInventoryItem();
  const deleteItem = useDeleteInventoryItem();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("kg");
  const [currentStock, setCurrentStock] = useState("");
  const [minimumStock, setMinimumStock] = useState("");

  const filteredItems = inventory.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenDialog = (item?: InventoryItem) => {
    if (item) {
      setEditingItem(item);
      setName(item.name);
      setUnit(item.unit);
      setCurrentStock(item.currentStock.toString());
      setMinimumStock(item.minimumStock.toString());
    } else {
      setEditingItem(null);
      setName("");
      setUnit("kg");
      setCurrentStock("");
      setMinimumStock("");
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    const data = {
      name,
      unit,
      currentStock: parseFloat(currentStock),
      minimumStock: parseFloat(minimumStock),
    };

    if (editingItem) {
      updateItem.mutate({ id: editingItem.id, data }, {
        onSuccess: () => {
          toast({ title: "Inventory item updated" });
          queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
          setIsDialogOpen(false);
        }
      });
    } else {
      createItem.mutate({ data }, {
        onSuccess: () => {
          toast({ title: "Inventory item created" });
          queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
          setIsDialogOpen(false);
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this inventory item?")) {
      deleteItem.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Item deleted" });
          queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
        }
      });
    }
  };

  const handleQuickStockUpdate = (id: number, currentStock: number) => {
    const newVal = prompt("Enter new stock quantity:", currentStock.toString());
    if (newVal !== null && !isNaN(parseFloat(newVal))) {
      updateItem.mutate({ id, data: { currentStock: parseFloat(newVal) } }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
        }
      });
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Inventory</h2>
          <p className="text-muted-foreground">Manage ingredients and raw materials.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="mr-2 h-4 w-4" />
              Add Inventory Item
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingItem ? "Edit Item" : "Add Inventory Item"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Ingredient Name</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rice, Onions" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Unit</label>
                  <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, liters, pcs" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Min. Stock Alert</label>
                  <Input type="number" step="0.1" value={minimumStock} onChange={(e) => setMinimumStock(e.target.value)} placeholder="0" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Current Stock</label>
                <Input type="number" step="0.1" value={currentStock} onChange={(e) => setCurrentStock(e.target.value)} placeholder="0" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={!name || !unit || !currentStock || !minimumStock || createItem.isPending || updateItem.isPending}>
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center bg-card border rounded-md px-3 py-2 max-w-sm shadow-sm">
        <Search className="h-4 w-4 text-muted-foreground mr-2" />
        <input 
          className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground"
          placeholder="Search inventory..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="border rounded-md bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Item Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Current Stock</TableHead>
              <TableHead>Min Stock</TableHead>
              <TableHead>Last Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading inventory...</TableCell>
              </TableRow>
            ) : filteredItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No items found.</TableCell>
              </TableRow>
            ) : (
              filteredItems.map((item) => {
                const isLowStock = item.currentStock <= item.minimumStock;
                return (
                  <TableRow key={item.id} className={isLowStock ? "bg-destructive/5" : ""}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>
                      {isLowStock ? (
                        <Badge variant="destructive" className="flex w-fit items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Low Stock
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400">
                          OK
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${isLowStock ? "text-destructive" : ""}`}>
                          {item.currentStock} {item.unit}
                        </span>
                        <Button variant="ghost" size="sm" className="h-6 px-2 text-xs text-primary" onClick={() => handleQuickStockUpdate(item.id, item.currentStock)}>
                          Update
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{item.minimumStock} {item.unit}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(item.lastUpdated), "MMM d, h:mm a")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(item)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
