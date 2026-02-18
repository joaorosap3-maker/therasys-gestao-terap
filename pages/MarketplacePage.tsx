import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';
import { Product } from '../types';

const MarketplacePage: React.FC = () => {
    const { user } = useAuth();
    const { selectedCompany } = useCompany();
    const [products, setProducts] = useState<Product[]>([]);
    const [profiles, setProfiles] = useState<any[]>([]);
    const [balance, setBalance] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [cart, setCart] = useState<{ product: Product, quantity: number }[]>([]);
    const [selectedBuyerId, setSelectedBuyerId] = useState<string>('');
    const [purchasing, setPurchasing] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<string>('Tudo');

    useEffect(() => {
        fetchData();
    }, [selectedCompany, user]);

    const fetchData = async () => {
        if (!user || !selectedCompany) {
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            // Fetch products
            const { data: productsData } = await supabase
                .from('products')
                .select('*')
                .eq('company_id', selectedCompany.id)
                .gt('stock', 0)
                .order('name');

            // Fetch profiles in the same company
            const { data: profilesData } = await supabase
                .from('profiles')
                .select('id, full_name, balance')
                .eq('company_id', selectedCompany.id)
                .order('full_name');

            if (productsData) setProducts(productsData as Product[]);
            if (profilesData) {
                setProfiles(profilesData);
                // Pre-select current user if not already set
                if (!selectedBuyerId) {
                    setSelectedBuyerId(user.id);
                }
            }

            // Update balance of the current user
            const currentUserProfile = profilesData?.find(p => p.id === user.id);
            if (currentUserProfile) setBalance(currentUserProfile.balance || 0);

        } catch (err) {
            console.error('Error fetching marketplace data:', err);
        } finally {
            setLoading(false);
        }
    };

    const addToCart = (product: Product) => {
        setCart(prev => {
            const existing = prev.find(item => item.product.id === product.id);
            if (existing) {
                if (existing.quantity >= product.stock) {
                    alert('Estoque insuficiente para adicionar mais unidades.');
                    return prev;
                }
                return prev.map(item =>
                    item.product.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            return [...prev, { product, quantity: 1 }];
        });
        setIsCartOpen(true);
    };

    const updateQuantity = (productId: string, delta: number) => {
        setCart(prev => prev.map(item => {
            if (item.product.id === productId) {
                const newQty = item.quantity + delta;
                if (newQty <= 0) return item;
                if (newQty > item.product.stock) {
                    alert('Limite de estoque atingido.');
                    return item;
                }
                return { ...item, quantity: newQty };
            }
            return item;
        }));
    };

    const removeFromCart = (productId: string) => {
        setCart(prev => prev.filter(item => item.product.id !== productId));
    };

    const cartTotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
    const selectedBuyer = profiles.find(p => p.id === selectedBuyerId);

    const categories = ['Tudo', ...Array.from(new Set(products.map(p => p.category || 'Geral')))];
    const filteredProducts = selectedCategory === 'Tudo'
        ? products
        : products.filter(p => (p.category || 'Geral') === selectedCategory);

    const handleCheckout = async () => {
        if (!selectedBuyer || cart.length === 0 || !selectedCompany) return;

        if (selectedBuyer.balance < cartTotal) {
            alert(`Saldo insuficiente para ${selectedBuyer.full_name}. Saldo: R$ ${selectedBuyer.balance.toFixed(2)}`);
            return;
        }

        const confirmCheckout = window.confirm(`Finalizar compra de R$ ${cartTotal.toFixed(2)} para ${selectedBuyer.full_name}?`);
        if (!confirmCheckout) return;

        setPurchasing(true);

        try {
            // Process each item in the cart
            for (const item of cart) {
                // 1. Record Transaction
                const { error: txError } = await supabase.from('transactions').insert([{
                    user_id: selectedBuyer.id,
                    company_id: selectedCompany.id,
                    amount: item.product.price * item.quantity,
                    type: 'DEBIT',
                    description: `Compra: ${item.quantity}x ${item.product.name}`,
                    product_id: item.product.id
                }]);
                if (txError) throw txError;

                // 2. Update Product Stock
                const { error: stockError } = await supabase
                    .from('products')
                    .update({ stock: item.product.stock - item.quantity })
                    .eq('id', item.product.id);
                if (stockError) throw stockError;
            }

            // 3. Update Buyer Balance
            const { error: balanceError } = await supabase
                .from('profiles')
                .update({ balance: selectedBuyer.balance - cartTotal })
                .eq('id', selectedBuyer.id);
            if (balanceError) throw balanceError;

            alert('Compra finalizada com sucesso!');
            setCart([]);
            setIsCartOpen(false);
            fetchData(); // Sync everything
        } catch (err: any) {
            console.error('Checkout error:', err);
            alert(`Erro ao processar compra: ${err.message}`);
        } finally {
            setPurchasing(false);
        }
    };

    return (
        <div className="flex h-[calc(100vh-64px)] overflow-hidden">
            {/* Main Product Grid */}
            <div className={`flex-1 overflow-y-auto p-6 transition-all ${isCartOpen ? 'mr-0' : ''}`}>
                <header className="flex justify-between items-end mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 dark:text-zinc-100 italic tracking-tighter">Mercadinho Interno</h1>
                        <p className="text-slate-500 text-sm">Selecione os produtos abaixo e use o carrinho para finalizar.</p>
                    </div>
                    <button
                        onClick={() => setIsCartOpen(!isCartOpen)}
                        className="relative bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-4 rounded-3xl hover:border-primary transition-all group"
                    >
                        <span className="material-symbols-outlined text-2xl text-slate-600 dark:text-zinc-400 group-hover:text-primary">shopping_cart</span>
                        {cart.length > 0 && (
                            <span className="absolute -top-1 -right-1 bg-primary text-white text-[10px] font-black size-6 rounded-full flex items-center justify-center border-4 border-white dark:border-zinc-900">
                                {cart.reduce((acc, i) => acc + i.quantity, 0)}
                            </span>
                        )}
                    </button>
                </header>

                {/* Category Filter Tabs */}
                <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border ${selectedCategory === cat
                                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
                                : 'bg-white text-slate-400 border-slate-100 dark:bg-zinc-900 dark:text-zinc-500 dark:border-zinc-800 hover:border-primary hover:text-primary'
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="size-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {filteredProducts.length === 0 ? (
                            <div className="col-span-full py-20 text-center bg-white dark:bg-zinc-900 rounded-3xl border-2 border-dashed border-slate-100 dark:border-zinc-800">
                                <span className="material-symbols-outlined text-5xl text-slate-200 mb-4">filter_list_off</span>
                                <p className="text-slate-400 italic">Nenhum item nesta categoria.</p>
                            </div>
                        ) : (
                            filteredProducts.map(product => (
                                <div key={product.id} className="group bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-3xl p-2 hover:shadow-xl transition-all duration-300 flex flex-col">
                                    <div className="aspect-square rounded-2xl bg-slate-50 dark:bg-zinc-800 overflow-hidden mb-2 relative">
                                        {product.image ? (
                                            <img src={product.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={product.name} />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-200">
                                                <span className="material-symbols-outlined text-2xl">inventory_2</span>
                                            </div>
                                        )}
                                        <div className="absolute top-2 right-2 bg-white/90 dark:bg-zinc-900/90 backdrop-blur px-2 py-1 rounded-full text-[8px] font-black text-slate-500 border border-slate-100 dark:border-zinc-700">
                                            ESTOQUE: {product.stock}
                                        </div>
                                    </div>

                                    <div className="px-1 pb-1 flex-1 flex flex-col">
                                        <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-sm mb-0.5 leading-tight truncate">{product.name}</h3>
                                        <p className="text-[10px] text-slate-400 mb-3 font-medium uppercase tracking-tighter italic">Pronta Entrega</p>

                                        <div className="mt-auto flex items-center justify-between gap-2">
                                            <div className="flex flex-col">
                                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter leading-none">Preço</span>
                                                <span className="text-sm font-black text-primary">R$ {product.price.toFixed(2)}</span>
                                            </div>
                                            <button
                                                onClick={() => addToCart(product)}
                                                className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 size-8 rounded-xl flex items-center justify-center hover:bg-primary dark:hover:bg-primary hover:text-white transition-all active:scale-95"
                                            >
                                                <span className="material-symbols-outlined text-base">add_shopping_cart</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Shopping Cart Sidebar */}
            {isCartOpen && (
                <div className="w-96 h-full bg-slate-50 dark:bg-zinc-950 border-l border-slate-200 dark:border-zinc-800 flex flex-col animate-in slide-in-from-right duration-300 shadow-2xl">
                    <div className="p-6 border-b border-slate-200 dark:border-zinc-800 flex justify-between items-center bg-white dark:bg-zinc-900">
                        <div>
                            <h2 className="text-xl font-display font-black italic text-slate-800 dark:text-zinc-100 lg:leading-none">Seu Carrinho</h2>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Sessão de Venda</p>
                        </div>
                        <button onClick={() => setIsCartOpen(false)} className="size-10 bg-slate-100 dark:bg-zinc-800 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors">
                            <span className="material-symbols-outlined">close</span>
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-8">
                        {/* Selected Buyer */}
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Quem está comprando?</label>
                            <select
                                value={selectedBuyerId}
                                onChange={e => setSelectedBuyerId(e.target.value)}
                                className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl px-4 py-3 text-sm font-bold focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all"
                            >
                                {profiles.map(p => (
                                    <option key={p.id} value={p.id}>{p.full_name} (Saldo: R$ {p.balance?.toFixed(2) || '0.00'})</option>
                                ))}
                            </select>
                        </div>

                        {/* Cart Items */}
                        <div className="space-y-4">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Itens Adicionados</p>
                            {cart.length === 0 ? (
                                <div className="text-center py-12 bg-white/50 dark:bg-zinc-900/50 rounded-3xl border border-dashed border-slate-200 dark:border-zinc-800">
                                    <p className="text-xs text-slate-400 italic">Carrinho vazio</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {cart.map(item => (
                                        <div key={item.product.id} className="bg-white dark:bg-zinc-900 p-3 rounded-2xl border border-slate-100 dark:border-zinc-800 flex items-center justify-between group">
                                            <div className="flex items-center gap-3">
                                                <div className="size-8 bg-slate-50 dark:bg-zinc-800 rounded-lg flex items-center justify-center text-slate-400 overflow-hidden">
                                                    {item.product.image ? (
                                                        <img src={item.product.image} className="size-full object-cover" alt="" />
                                                    ) : (
                                                        <span className="material-symbols-outlined text-[10px]">inventory_2</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-[11px] font-bold text-slate-800 dark:text-zinc-200 leading-none mb-1 truncate w-24">{item.product.name}</p>
                                                    <p className="text-[9px] text-slate-400 font-bold">R$ {item.product.price.toFixed(2)}</p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <div className="flex items-center bg-slate-50 dark:bg-zinc-800 rounded-lg p-0.5 border border-slate-100 dark:border-zinc-700">
                                                    <button
                                                        onClick={() => updateQuantity(item.product.id, -1)}
                                                        className="size-6 flex items-center justify-center text-slate-400 hover:text-primary transition-colors disabled:opacity-30"
                                                        disabled={item.quantity <= 1}
                                                    >
                                                        <span className="material-symbols-outlined text-sm">remove</span>
                                                    </button>
                                                    <span className="w-5 text-center text-[10px] font-black text-slate-700 dark:text-zinc-300">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        onClick={() => updateQuantity(item.product.id, 1)}
                                                        className="size-6 flex items-center justify-center text-slate-400 hover:text-primary transition-colors disabled:opacity-30"
                                                        disabled={item.quantity >= item.product.stock}
                                                    >
                                                        <span className="material-symbols-outlined text-sm">add</span>
                                                    </button>
                                                </div>

                                                <button
                                                    onClick={() => removeFromCart(item.product.id)}
                                                    className="size-7 bg-red-50 dark:bg-red-500/10 text-red-500 rounded-lg flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"
                                                >
                                                    <span className="material-symbols-outlined text-[16px]">delete</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer / Total */}
                    <div className="p-6 bg-white dark:bg-zinc-900 border-t border-slate-200 dark:border-zinc-800 space-y-4">
                        <div className="flex justify-between items-end">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total da Compra</span>
                            <span className="text-3xl font-display font-black text-primary">R$ {cartTotal.toFixed(2)}</span>
                        </div>

                        <button
                            disabled={cart.length === 0 || purchasing}
                            onClick={handleCheckout}
                            className="w-full py-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-[2rem] font-black uppercase tracking-widest text-xs hover:bg-primary dark:hover:bg-primary hover:text-white transition-all disabled:opacity-20 flex items-center justify-center gap-2 shadow-xl shadow-primary/5 active:scale-95"
                        >
                            {purchasing ? (
                                <>
                                    <span className="animate-spin material-symbols-outlined">sync</span>
                                    <span>Processando...</span>
                                </>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined">check_circle</span>
                                    <span>Finalizar Venda</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MarketplacePage;
