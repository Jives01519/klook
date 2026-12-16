import { useState, useRef, useEffect } from 'react';
import { Plus, Trash2, Edit, Image as ImageIcon, Star, Heart, Eye, Images, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from 'sonner';
import { getCarouselProducts, fetchCarouselProductsFromCloud, saveCarouselProductsToCloud, subscribeCarouselProducts, MEMBERSHIP_LEVELS, type CarouselProduct, type ContentMembershipLevel } from '@/lib/contentStore';

const brandColors: Record<string, string> = {
  SHEIN: '0 0% 10%', Amazon: '33 100% 50%', Walmart: '210 80% 45%',
  Alibaba: '25 90% 52%', eBay: '0 72% 50%', Target: '0 72% 50%',
  Nike: '0 0% 15%', Zara: '0 0% 10%',
};

const levelLabels: Record<ContentMembershipLevel, string> = {
  trial: 'Trial',
  normal: 'Normal', silver: 'Silver', gold: 'Gold', platinum: 'Platinum', diamond: 'Diamond',
};

const levelColors: Record<ContentMembershipLevel, string> = {
  trial: 'bg-teal-400',
  normal: 'bg-muted', silver: 'bg-gray-300', gold: 'bg-amber-400', platinum: 'bg-cyan-300', diamond: 'bg-purple-400',
};

export default function CarouselPosters() {
  const [activeLevel, setActiveLevel] = useState<ContentMembershipLevel>('normal');
  const [productsByLevel, setProductsByLevel] = useState<Record<ContentMembershipLevel, CarouselProduct[]>>(() => {
    const result = {} as Record<ContentMembershipLevel, CarouselProduct[]>;
    for (const level of MEMBERSHIP_LEVELS) {
      result[level] = getCarouselProducts(level);
    }
    return result;
  });
  const [editProduct, setEditProduct] = useState<CarouselProduct | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ title: '', image: '', price: '', brand: '', tag: '', rating: '', reviews: '', likes: '', sold: '' });
  const fileRef = useRef<HTMLInputElement>(null);
  const editFileRef = useRef<HTMLInputElement>(null);
  const bulkFileRef = useRef<HTMLInputElement>(null);
  const [bulkLevel, setBulkLevel] = useState<ContentMembershipLevel | null>(null);
  const [bulkSelection, setBulkSelection] = useState<number[]>([]);

  const products = productsByLevel[activeLevel];

  // Pull latest from cloud on mount so admin always sees the shared canonical list
  useEffect(() => {
    (async () => {
      const updates: Partial<Record<ContentMembershipLevel, CarouselProduct[]>> = {};
      for (const level of MEMBERSHIP_LEVELS) {
        const cloud = await fetchCarouselProductsFromCloud(level);
        // Merge cloud with bundled defaults so newly-added default products (e.g. expanded to 16)
        // appear even when cloud still has the old shorter list.
        // We temporarily clear local cache to read true defaults from contentStore.
        const cacheKey = `dm_carousel_products_${level}`;
        const cached = localStorage.getItem(cacheKey);
        localStorage.removeItem(cacheKey);
        const defaults = getCarouselProducts(level);
        if (cached) localStorage.setItem(cacheKey, cached);

        const base = cloud ?? defaults;
        const ids = new Set(base.map(p => p.id));
        const extras = defaults.filter(p => !ids.has(p.id));
        const merged = extras.length ? [...base, ...extras] : base;
        updates[level] = merged;
        if (extras.length > 0) {
          const saved = await saveCarouselProductsToCloud(merged, level);
          if (!saved) toast.error(`Could not sync default ${levelLabels[level]} carousel products`);
        }
      }
      if (Object.keys(updates).length) {
        setProductsByLevel(prev => ({ ...prev, ...updates }));
      }
    })();
  }, []);

  useEffect(() => {
    const unsubscribers = MEMBERSHIP_LEVELS.map(level =>
      subscribeCarouselProducts(level, items => {
        setProductsByLevel(prev => ({ ...prev, [level]: items }));
      })
    );
    return () => unsubscribers.forEach(unsubscribe => unsubscribe());
  }, []);

  const persist = async (items: CarouselProduct[]) => {
    const previous = productsByLevel[activeLevel];
    const updated = { ...productsByLevel, [activeLevel]: items };
    setProductsByLevel(updated);
    const saved = await saveCarouselProductsToCloud(items, activeLevel);
    if (!saved) {
      setProductsByLevel(current => ({ ...current, [activeLevel]: previous }));
      toast.error('Carousel changes could not be saved to the server.');
    }
    return saved;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'add' | 'edit') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      if (target === 'add') setForm(p => ({ ...p, image: url }));
      else if (editProduct) setEditProduct({ ...editProduct, image: url });
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = async () => {
    if (!form.title.trim()) { toast.error('Title required'); return; }
    const product: CarouselProduct = {
      id: Date.now(), title: form.title.trim(), image: form.image,
      price: parseFloat(form.price) || 0, brand: form.brand || 'Amazon',
      tag: form.tag || 'NEW', rating: parseFloat(form.rating) || 4.5,
      reviews: parseInt(form.reviews) || 0, likes: parseInt(form.likes) || 0, sold: parseInt(form.sold) || 0,
    };
    if (!(await persist([...products, product]))) return;
    toast.success(`Product added to ${levelLabels[activeLevel]} carousel`);
    setForm({ title: '', image: '', price: '', brand: '', tag: '', rating: '', reviews: '', likes: '', sold: '' });
    setAddOpen(false);
  };

  const handleEditSave = async () => {
    if (!editProduct) return;
    if (!(await persist(products.map(p => p.id === editProduct.id ? editProduct : p)))) return;
    toast.success('Product updated');
    setEditProduct(null);
  };

  const handleDelete = async (id: number) => {
    if (await persist(products.filter(p => p.id !== id))) toast.success('Product removed');
  };

  const toggleBulk = (level: ContentMembershipLevel) => {
    if (bulkLevel === level) { setBulkLevel(null); setBulkSelection([]); }
    else { setBulkLevel(level); setBulkSelection([]); }
  };

  const toggleBulkPick = (id: number) => {
    setBulkSelection(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleBulkFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (e.target) e.target.value = '';
    if (!files.length || !bulkLevel || bulkSelection.length === 0) return;
    const items = productsByLevel[bulkLevel];
    const reads = await Promise.all(files.map(f => new Promise<string>(res => {
      const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(f);
    })));
    const updated = items.map(p => {
      const idx = bulkSelection.indexOf(p.id);
      if (idx === -1 || idx >= reads.length) return p;
      return { ...p, image: reads[idx] };
    });
    const saved = await saveCarouselProductsToCloud(updated, bulkLevel);
    if (!saved) {
      toast.error('Carousel images could not be saved to the server.');
      return;
    }
    setProductsByLevel(prev => ({ ...prev, [bulkLevel]: updated }));
    toast.success(`Replaced ${Math.min(reads.length, bulkSelection.length)} image(s)`);
    setBulkSelection([]);
  };

  return (
    <div className="space-y-4">

      <Accordion type="multiple" className="space-y-2">
        {MEMBERSHIP_LEVELS.map(level => (
          <AccordionItem key={level} value={level} className="border rounded-xl overflow-hidden">
            <AccordionTrigger className="px-4 py-3 hover:no-underline">
              <div className="flex items-center gap-2">
                <span className={`h-3 w-3 rounded-full ${levelColors[level]}`} />
                <span className="font-display font-bold text-sm">{levelLabels[level]}</span>
                <span className="text-xs text-muted-foreground">({productsByLevel[level].length} products)</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="flex items-center gap-2 flex-wrap mb-4">
                <Button className="gap-2" size="sm" disabled={bulkLevel === level} onClick={() => { setActiveLevel(level); setAddOpen(true); }}><Plus className="h-4 w-4" /> Add Product</Button>
                <Button className="gap-2" size="sm" variant={bulkLevel === level ? 'default' : 'outline'} onClick={() => toggleBulk(level)}>
                  <Images className="h-4 w-4" /> {bulkLevel === level ? 'Cancel Bulk' : 'Bulk Replace Photos'}
                </Button>
                {bulkLevel === level && (
                  <>
                    <Button size="sm" disabled={bulkSelection.length === 0} onClick={() => bulkFileRef.current?.click()} className="gap-2">
                      <Check className="h-4 w-4" /> Upload ({bulkSelection.length})
                    </Button>
                    <input ref={bulkFileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleBulkFiles} />
                    <span className="text-xs text-muted-foreground">Tap products in order, then upload images.</span>
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {productsByLevel[level].map(p => {
                  const inBulk = bulkLevel === level;
                  const selIdx = bulkSelection.indexOf(p.id);
                  return (
                  <div key={p.id} onClick={() => inBulk && toggleBulkPick(p.id)} className={`rounded-xl border bg-card overflow-hidden shadow-sm ${inBulk ? 'cursor-pointer hover:ring-2 ring-primary' : ''} ${selIdx !== -1 ? 'ring-2 ring-primary' : ''}`}>
                    <div className="relative h-32 bg-muted">
                      {p.image ? <img src={p.image} alt={p.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><ImageIcon className="h-8 w-8 text-muted-foreground/40" /></div>}
                      <span className="absolute top-1.5 left-1.5 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-accent text-accent-foreground">{p.tag}</span>
                      <span className="absolute top-1.5 right-1.5 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full text-white" style={{ backgroundColor: `hsl(${brandColors[p.brand] || '0 0% 50%'})` }}>{p.brand}</span>
                      {selIdx !== -1 && <span className="absolute inset-0 bg-primary/30 flex items-center justify-center"><span className="h-8 w-8 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center">{selIdx + 1}</span></span>}
                    </div>
                    <div className="p-2.5 space-y-1.5">
                      <p
                        className="text-xs font-semibold truncate cursor-pointer hover:text-primary"
                        title="Double-click to search on Google"
                        onDoubleClick={(e) => { e.stopPropagation(); window.open(`https://www.google.com/search?q=${encodeURIComponent(p.title)}`, '_blank', 'noopener,noreferrer'); }}
                      >{p.title}</p>
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span className="text-[10px] font-bold">{p.rating}</span>
                        <span className="text-[9px] text-muted-foreground">({(p.reviews / 1000).toFixed(1)}k)</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <span className="flex items-center gap-0.5 text-[9px]"><Heart className="h-2.5 w-2.5 fill-destructive text-destructive" />{(p.likes / 1000).toFixed(1)}k</span>
                        <span className="flex items-center gap-0.5 text-[9px]"><Eye className="h-2.5 w-2.5" />{(p.sold / 1000).toFixed(1)}k sold</span>
                      </div>
                      <span className="text-sm font-bold text-primary">${p.price}</span>
                    </div>
                    <div className="border-t flex">
                      <button disabled={inBulk} onClick={(e) => { e.stopPropagation(); setActiveLevel(level); setEditProduct({ ...p }); }} className="flex-1 py-2 flex items-center justify-center text-xs text-muted-foreground hover:bg-muted/50 transition-colors gap-1 disabled:opacity-40"><Edit className="h-3.5 w-3.5" /> Edit</button>
                      <button disabled={inBulk} onClick={(e) => { e.stopPropagation(); setActiveLevel(level); handleDelete(p.id); }} className="flex-1 py-2 flex items-center justify-center text-xs text-destructive hover:bg-destructive/10 border-l transition-colors gap-1 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
                    </div>
                  </div>
                  );
                })}
              </div>

              {productsByLevel[level].length === 0 && <div className="text-center py-8 text-muted-foreground text-sm">No carousel products for {levelLabels[level]} level yet.</div>}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Add Product to {levelLabels[activeLevel]}</DialogTitle><DialogDescription>This product will appear in the {levelLabels[activeLevel]} level carousel.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">Title</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Product title" /></div>
            <div className="space-y-1">
              <Label className="text-xs">Image URL</Label>
              <Input value={form.image} onChange={e => setForm(p => ({ ...p, image: e.target.value }))} placeholder="https://..." />
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => handleFileUpload(e, 'add')} />
              <Button size="sm" variant="outline" className="text-xs w-full" onClick={() => fileRef.current?.click()}>Upload Image</Button>
            </div>
            {form.image && <div className="rounded-lg overflow-hidden h-32 bg-muted"><img src={form.image} alt="Preview" className="w-full h-full object-cover" /></div>}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Price ($)</Label><Input type="number" min="0" step="0.01" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} /></div>
              <div className="space-y-1"><Label className="text-xs">Brand</Label><Input value={form.brand} onChange={e => setForm(p => ({ ...p, brand: e.target.value }))} placeholder="Amazon, Nike..." /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Tag</Label><Input value={form.tag} onChange={e => setForm(p => ({ ...p, tag: e.target.value }))} placeholder="NEW, HOT, SALE" /></div>
              <div className="space-y-1"><Label className="text-xs">Rating</Label><Input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={e => setForm(p => ({ ...p, rating: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1"><Label className="text-xs">Reviews</Label><Input type="number" min="0" value={form.reviews} onChange={e => setForm(p => ({ ...p, reviews: e.target.value }))} /></div>
              <div className="space-y-1"><Label className="text-xs">Likes</Label><Input type="number" min="0" value={form.likes} onChange={e => setForm(p => ({ ...p, likes: e.target.value }))} /></div>
              <div className="space-y-1"><Label className="text-xs">Sold</Label><Input type="number" min="0" value={form.sold} onChange={e => setForm(p => ({ ...p, sold: e.target.value }))} /></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button><Button size="sm" onClick={handleAdd}>Add Product</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editProduct} onOpenChange={() => setEditProduct(null)}>
        <DialogContent className="max-w-sm max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Carousel Product</DialogTitle><DialogDescription>Changes reflect instantly on the Starting page.</DialogDescription></DialogHeader>
          {editProduct && (
            <div className="space-y-3">
              <div className="space-y-1"><Label className="text-xs">Title</Label><Input value={editProduct.title} onChange={e => setEditProduct({ ...editProduct, title: e.target.value })} /></div>
              <div className="space-y-1">
                <Label className="text-xs">Image URL</Label>
                <Input value={editProduct.image} onChange={e => setEditProduct({ ...editProduct, image: e.target.value })} />
                <input ref={editFileRef} type="file" accept="image/*" className="hidden" onChange={e => handleFileUpload(e, 'edit')} />
                <Button size="sm" variant="outline" className="text-xs w-full" onClick={() => editFileRef.current?.click()}>Upload Image</Button>
              </div>
              {editProduct.image && <div className="rounded-lg overflow-hidden h-32 bg-muted"><img src={editProduct.image} alt="Preview" className="w-full h-full object-cover" /></div>}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label className="text-xs">Price ($)</Label><Input type="number" min="0" step="0.01" value={editProduct.price} onChange={e => setEditProduct({ ...editProduct, price: parseFloat(e.target.value) || 0 })} /></div>
                <div className="space-y-1"><Label className="text-xs">Brand</Label><Input value={editProduct.brand} onChange={e => setEditProduct({ ...editProduct, brand: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label className="text-xs">Tag</Label><Input value={editProduct.tag} onChange={e => setEditProduct({ ...editProduct, tag: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">Rating</Label><Input type="number" min="0" max="5" step="0.1" value={editProduct.rating} onChange={e => setEditProduct({ ...editProduct, rating: parseFloat(e.target.value) || 0 })} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1"><Label className="text-xs">Reviews</Label><Input type="number" min="0" value={editProduct.reviews} onChange={e => setEditProduct({ ...editProduct, reviews: parseInt(e.target.value) || 0 })} /></div>
                <div className="space-y-1"><Label className="text-xs">Likes</Label><Input type="number" min="0" value={editProduct.likes} onChange={e => setEditProduct({ ...editProduct, likes: parseInt(e.target.value) || 0 })} /></div>
                <div className="space-y-1"><Label className="text-xs">Sold</Label><Input type="number" min="0" value={editProduct.sold} onChange={e => setEditProduct({ ...editProduct, sold: parseInt(e.target.value) || 0 })} /></div>
              </div>
            </div>
          )}
          <DialogFooter><Button className="w-full" onClick={handleEditSave}>Save Changes</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
