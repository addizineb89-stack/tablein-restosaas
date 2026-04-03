"use client";

import { useCartStore } from "@/store/cart";
import { Plus } from "lucide-react";

export default function MenuItem({ item }: { item: any }) {
  const addItem = useCartStore((state) => state.addItem);

  const handleAdd = () => {
    addItem({
      id: item.id,
      name: item.name,
      price: item.price,
    });
  };

  return (
    <div className="bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800/50 hover:border-zinc-800 rounded-2xl p-4 flex gap-4 transition-all group cursor-pointer" onClick={handleAdd}>
      <div className="flex-1">
        <h3 className="font-bold text-lg mb-1 group-hover:text-primary-500 transition-colors">
          {item.name}
        </h3>
        <p className="text-sm text-zinc-400 mb-3 line-clamp-2">
          {item.description}
        </p>
        <span className="font-bold text-primary-400">{item.price}</span>
      </div>
      <div className="relative w-28 h-28 rounded-xl overflow-hidden shrink-0">
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-full object-cover"
        />
        <button 
          className="absolute -bottom-2 -right-2 w-10 h-10 bg-primary-500 hover:bg-primary-600 rounded-tl-xl rounded-br-xl flex items-center justify-center text-white shadow-lg transition-colors cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            handleAdd();
          }}
        >
          <Plus size={20} />
        </button>
      </div>
    </div>
  );
}
