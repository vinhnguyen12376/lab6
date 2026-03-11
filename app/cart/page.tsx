"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import { useCart, parsePrice } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function CartPage() {
    const { cart, removeFromCart, updateQuantity, totalPrice, clearCart } = useCart();
    const router = useRouter();

    const [loading, setLoading] = useState(false);
    const [address, setAddress] = useState("");

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(amount);
    };

    const handleCheckout = async () => {
        if (cart.length === 0) return;

        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            alert("Bạn cần đăng nhập để thanh toán!");
            router.push("/login");
            return;
        }

        if (!address.trim()) {
            alert("Vui lòng nhập địa chỉ giao hàng!");
            return;
        }

        setLoading(true);

        try {
            const currentUserId = session.user.id;

            const { data: orderData, error: orderError } = await supabase
                .from('orders')
                .insert([{
                    userid: currentUserId,
                    totalamount: totalPrice,
                    deliveryaddress: address
                }])
                .select()
                .single();

            if (orderError) throw orderError;

            const createdOrderId = orderData.orderid || orderData.id;

            const orderItemsData = cart.map((item) => ({
                orderid: createdOrderId,
                productid: item.id.toString(),
                productname: item.name,
                quantity: item.quantity,
                unitprice: parsePrice(item.price)
            }));

            const { error: itemsError } = await supabase
                .from('orderitems')
                .insert(orderItemsData);

            if (itemsError) throw itemsError;

            clearCart();
            alert("Đặt hàng thành công!");
            router.push("/orderhistory");

        } catch (error: any) {
            console.error("Lỗi khi thanh toán:", error);
            alert("Có lỗi xảy ra khi đặt hàng: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <Navbar />
            <div className="container mx-auto py-10 px-4">
                <h1 className="text-3xl font-bold mb-8 text-center">Giỏ Hàng Của Bạn</h1>

                {cart.length === 0 ? (
                    <div className="text-center">
                        <p className="text-lg text-gray-500 mb-4">Giỏ hàng đang trống</p>
                        <Link href="/">
                            <Button>Tiếp tục mua sắm</Button>
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-sm">
                            <div className="space-y-6">
                                {cart.map((item) => (
                                    <div key={item.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 border-b pb-4 last:border-0">
                                        <img src={item.image} alt={item.name} className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-md" />
                                        
                                        <div className="flex-1 w-full flex flex-col gap-3 sm:gap-0">
                                            <div className="flex justify-between items-start sm:block w-full">
                                                <h3 className="font-semibold text-base sm:text-lg line-clamp-2 pr-2 sm:pr-0">{item.name}</h3>
                                                {/* On mobile, show immediate price or total next to title if desired, but here we just keep title top */}
                                            </div>

                                            <div className="flex items-center justify-between mt-2 w-full sm:mt-0 sm:flex-none">
                                                <p className="text-gray-600 sm:hidden block">{item.price}</p>
                                                
                                                <div className="flex items-center gap-2 sm:ml-4">
                                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, item.quantity - 1)}>-</Button>
                                                    <Input type="number" min={1} value={item.quantity} onChange={(e) => updateQuantity(item.id, Number(e.target.value))} className="w-12 sm:w-16 h-8 text-center px-1" />
                                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</Button>
                                                </div>

                                                <div className="flex items-center gap-4 sm:hidden">
                                                    <p className="font-bold text-blue-600">
                                                        {formatCurrency(parsePrice(item.price) * item.quantity)}
                                                    </p>
                                                    <Button variant="ghost" size="icon" className="text-red-500 hover:bg-red-50" onClick={() => removeFromCart(item.id)}>
                                                        <Trash2 className="w-5 h-5" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Desktop only total price and trash icon */}
                                        <div className="hidden sm:block text-right min-w-[120px]">
                                            <p className="font-bold text-blue-600">
                                                {formatCurrency(parsePrice(item.price) * item.quantity)}
                                            </p>
                                        </div>

                                        <div className="hidden sm:block">
                                            <Button variant="destructive" size="icon" onClick={() => removeFromCart(item.id)}>
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <Button variant="outline" className="mt-6 w-full sm:w-auto" onClick={clearCart}>
                                Xóa tất cả
                            </Button>
                        </div>

                        <div className="lg:col-span-1">
                            <div className="bg-white p-6 rounded-lg shadow-sm sticky top-24">
                                <h2 className="text-xl font-bold mb-4">Tổng đơn hàng</h2>

                                <div className="mb-4 text-left">
                                    <Label htmlFor="address" className="mb-2 block">Địa chỉ giao hàng:</Label>
                                    <Input
                                        id="address"
                                        placeholder="Nhập địa chỉ của bạn..."
                                        value={address}
                                        onChange={(e) => setAddress(e.target.value)}
                                        className="w-full"
                                    />
                                </div>

                                <div className="flex justify-between mb-2 mt-4 border-t pt-4">
                                    <span>Tạm tính:</span>
                                    <span>{formatCurrency(totalPrice)}</span>
                                </div>
                                <div className="flex justify-between mb-4 border-b pb-4">
                                    <span>Giảm giá:</span>
                                    <span>0 ₫</span>
                                </div>
                                <div className="flex justify-between text-xl font-bold mb-6 text-red-600">
                                    <span>Tổng cộng:</span>
                                    <span>{formatCurrency(totalPrice)}</span>
                                </div>

                                <Button
                                    className="w-full py-6 text-lg"
                                    onClick={handleCheckout}
                                    disabled={loading}
                                >
                                    {loading ? "Đang xử lý..." : "Thanh Toán Ngay"}
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}