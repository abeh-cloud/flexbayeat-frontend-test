"use client";
import React, { useState, useEffect, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from 'next/image';
import {
  Plus,
  Pencil,
  Loader2,
  UtensilsCrossed,
  Menu,
  X,
  ChevronDown,
  Trash2,
  MoreHorizontal,
} from "lucide-react";
import { useCategoriesQuery } from "@/features/vendor/hooks/useMenuQuery";
import { useCategoryMutation, useItemMutation } from "@/features/vendor/hooks/useMenuMutation";
import { CategoryModal } from "@/features/vendor/components/CategoryModal";
import { ItemDrawer } from "@/features/vendor/components/ItemDrawer";
import { MenuItem, MenuItemStatus, CreateCategoryPayload, CreateMenuItemPayload } from "@/features/vendor/types/menu.types";

const statusConfig = {
  AVAILABLE: { label: 'Available', color: 'bg-green-100 text-green-700' },
  OUT_OF_STOCK: { label: 'Sold Out', color: 'bg-red-100 text-red-700' },
  HIDDEN: { label: 'Hidden', color: 'bg-stone-100 text-stone-500' },
};

const MenuItemCard = ({ item, onEdit, onStatusChange, isUpdating }: { item: MenuItem, onEdit:()=>void, onStatusChange:(s:MenuItemStatus)=>void, isUpdating: boolean }) => (
  <div className="bg-white rounded-xl shadow-sm border border-stone-200/80 group">
    <div className="relative h-40">
      <Image src={item.imageUrl || '/public/images/meals/pepper-burger.png'} alt={item.name} layout="fill" objectFit="cover" className="rounded-t-xl" />
      <div className="absolute top-2 right-2">
        <StatusToggle currentStatus={item.status} onChange={onStatusChange} isLoading={isUpdating} />
      </div>
    </div>
    <div className="p-4">
      <h3 className="font-bold text-stone-800 truncate">{item.name}</h3>
      <p className="text-xs text-stone-500 h-8 line-clamp-2 mt-1">{item.description}</p>
      <div className="flex justify-between items-center mt-4">
        <p className="font-extrabold text-lg text-stone-800">{Number(item.price).toLocaleString()} XAF</p>
        <button onClick={onEdit} className="bg-stone-100 group-hover:bg-amber-100 text-stone-600 group-hover:text-amber-700 p-2 rounded-lg transition-all">
          <Pencil size={16} />
        </button>
      </div>
    </div>
  </div>
);

const StatusToggle = ({ currentStatus, onChange, isLoading }: { currentStatus: MenuItemStatus, onChange: (s:MenuItemStatus)=>void, isLoading: boolean }) => {
  const [isOpen, setIsOpen] = useState(false);
  const statuses: MenuItemStatus[] = ['AVAILABLE', 'OUT_OF_STOCK', 'HIDDEN'];
  const currentConf = statusConfig[currentStatus];

  if (isLoading) return <div className="p-2 bg-white/80 rounded-full shadow-md"><Loader2 className="animate-spin text-stone-500" size={16}/></div>

  return (
    <div className="relative">
      <button onClick={() => setIsOpen(!isOpen)} className={`flex items-center gap-2 text-xs font-bold py-1.5 px-3 rounded-full shadow-md transition-all ${currentConf.color} bg-white/80 backdrop-blur-sm`}>
        {currentConf.label} <ChevronDown size={14} className={`${isOpen ? 'rotate-180' : ''} transition-transform`} />
      </button>
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-36 bg-white rounded-lg shadow-xl border border-stone-200/80 p-1 z-10">
          {statuses.map(status => (
            <button
              key={status}
              onClick={() => { onChange(status); setIsOpen(false); }}
              className={`w-full text-left text-sm px-3 py-1.5 rounded-md hover:bg-stone-100 ${status === currentStatus ? 'font-bold text-amber-600' : 'text-stone-700'}`}
            >
              {statusConfig[status].label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function CategoryRow({
  category,
  isActive,
  itemCount,
  onSelect,
  onDelete,
}: {
  category: { id: string; name: string; isActive: boolean };
  isActive: boolean;
  itemCount: number;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  return (
    <div className="group relative flex items-center">
      <button
        onClick={onSelect}
        className={`flex-1 flex items-center justify-between px-3 py-2.5 text-sm font-semibold rounded-lg transition-colors text-left ${
          isActive ? 'bg-amber-100 text-amber-700' : 'text-stone-600 hover:bg-stone-100'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate">{category.name}</span>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ml-2 ${
          isActive ? 'bg-amber-200' : 'bg-stone-200'
        }`}>
          {itemCount}
        </span>
      </button>

      <div ref={menuRef} className="relative shrink-0">
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
        >
          <MoreHorizontal size={16} />
        </button>
        {menuOpen && (
          <div className="absolute right-0 top-full mt-1 w-44 bg-white rounded-lg shadow-xl border border-stone-200/80 p-1 z-50">
            {/*
            <button
              onClick={() => { onToggleVisibility(); setMenuOpen(false); }}
              className="w-full flex items-center gap-2 text-sm px-3 py-2 rounded-md hover:bg-stone-100 text-stone-700"
            >
              {category.isActive ? (
                <><EyeOff size={15} className="text-stone-500"/> Hide from customers</>
              ) : (
                <><Eye size={15} className="text-stone-500"/> Show to customers</>
              )}
            </button>
            <div className="border-t border-stone-100 my-1" />
            */}
            <button
              onClick={() => { onDelete(); setMenuOpen(false); }}
              className="w-full flex items-center gap-2 text-sm px-3 py-2 rounded-md hover:bg-red-50 text-red-600"
            >
              <Trash2 size={15} /> Delete category
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function DeleteConfirmModal({
  categoryName,
  onConfirm,
  onCancel,
  isDeleting,
}: {
  categoryName: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting: boolean;
}) {
  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4 pointer-events-none">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm pointer-events-auto p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
              <Trash2 size={15} className="text-red-600" />
            </div>
            <h2 className="text-sm font-black uppercase tracking-tight text-zinc-900">
              Delete category
            </h2>
          </div>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Are you sure you want to delete <span className="font-semibold text-zinc-800">&ldquo;{categoryName}&rdquo;</span>?
            All menu items in this category will also be removed. This cannot be undone.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={isDeleting}
              className="flex-1 px-4 py-2.5 border border-zinc-200 rounded-lg text-sm font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isDeleting}
              className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isDeleting && <Loader2 size={14} className="animate-spin" />}
              Delete
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function VendorMenuPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeCategoryId = searchParams.get("category");

  const { categories, allItems, isLoadingCategories, isErrorCategories } = useCategoriesQuery();
  const { createCategory, isCreatingCategory, deleteCategory, isDeletingCategory } = useCategoryMutation();
  const { createItem, isCreatingItem, updateItem, isUpdatingItem, updateItemStatus, isUpdatingStatus, updatingStatusId } = useItemMutation();

  const [categoryModal, setCategoryModal] = useState<{ open: boolean }>({ open: false });
  const [deleteConfirm, setDeleteConfirm] = useState<{ categoryId: string; categoryName: string } | null>(null);
  const [itemDrawer, setItemDrawer] = useState<{ open: boolean, editing: MenuItem | null }>({ open: false, editing: null });
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [itemError, setItemError] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false); // New state for mobile sidebar

  const handleCategorySubmit = (payload: CreateCategoryPayload) => {
    setCategoryError(null);
    createCategory(payload, {
      onSuccess: () => setCategoryModal({ open: false }),
      onError: (err: Error) => setCategoryError(err.message || 'Failed to create category.'),
    });
  };

  const handleItemSubmit = (payload: CreateMenuItemPayload) => {
    setItemError(null);
    if (itemDrawer.editing) {
      updateItem(
        { id: itemDrawer.editing.id, payload },
        {
          onSuccess: () => setItemDrawer({ open: false, editing: null }),
          onError: (err: Error) => setItemError(err.message || 'Failed to update item.'),
        }
      );
    } else {
      createItem(payload, {
        onSuccess: () => setItemDrawer({ open: false, editing: null }),
        onError: (err: Error) => setItemError(err.message || 'Failed to add item.'),
      });
    }
  };

  useEffect(() => {
    if (categories.length > 0 && !activeCategoryId) {
      router.replace(`?category=${categories[0].id}`);
    }
  }, [categories, activeCategoryId, router]);

  const activeCategory = categories.find(c => c.id === activeCategoryId) ?? categories[0] ?? null;
  const activeItems = allItems.filter(item => item.menuCategoryId === activeCategory?.id);

  const handleUpdateItemStatus = (itemId: string, status: MenuItemStatus) => {
    updateItemStatus({ id: itemId, payload: { status }});
  }

  if (isLoadingCategories) return <div className="w-full h-full flex items-center justify-center"><Loader2 className="animate-spin text-amber-500" size={32}/></div>;
  if (isErrorCategories) return <div className="p-8"><p className="text-red-500">Failed to load menu data.</p></div>;

  return (
    <div className="flex flex-col sm:flex-row h-full bg-stone-50">
      {/* Mobile Sidebar Toggle */}
      <div className="lg:hidden p-4 bg-white border-b border-stone-200/80 flex justify-between items-center">
        <h2 className="text-lg font-bold text-stone-800">{activeCategory?.name || 'Menu'}</h2>
        <button onClick={() => setMobileSidebarOpen(true)} className="flex items-center gap-2 bg-amber-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-amber-600 transition-all shadow-sm">
          <Menu size={18}/> Show Categories
        </button>
      </div>

      {/* Left Pane: Categories */}
      <aside className={`fixed lg:static top-0 left-0 h-full w-64 bg-white border-r border-stone-200/80 flex flex-col p-4 z-40 transition-transform duration-300 ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex justify-between items-center lg:hidden mb-4">
          <h2 className="text-lg font-bold text-stone-800 px-2">Categories</h2>
          <button onClick={() => setMobileSidebarOpen(false)} className="p-2 rounded-lg hover:bg-stone-100">
            <X size={20}/>
          </button>
        </div>
        <h2 className="hidden lg:block text-lg font-bold text-stone-800 px-2">Categories</h2> {/* Show on desktop */}
        <div className="mt-4 flex-grow space-y-1 overflow-y-auto">
          {categories.length === 0 ? (
            <div className="text-center py-8 px-4">
              <p className="text-sm font-medium text-stone-500">No categories yet</p>
              <p className="text-xs text-stone-400 mt-1">Create your first category to start adding menu items.</p>
            </div>
          ) : (
            categories.map(cat => (
              <CategoryRow
                key={cat.id}
                category={cat}
                isActive={activeCategory?.id === cat.id}
                itemCount={allItems.filter(i => i.menuCategoryId === cat.id).length}
                onSelect={() => { router.push(`?category=${cat.id}`); setMobileSidebarOpen(false); }}
                onDelete={() => setDeleteConfirm({ categoryId: cat.id, categoryName: cat.name })}
              />
            ))
          )}
        </div>
        <button onClick={() => setCategoryModal({ open: true })} className="w-full mt-4 flex items-center justify-center gap-2 bg-stone-800 text-white font-bold py-3 rounded-lg hover:bg-stone-900 transition-all">
          <Plus size={16}/> New Category
        </button>
      </aside>

      {/* Backdrop for mobile sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setMobileSidebarOpen(false)}></div>
      )}

      {/* Right Pane: Menu Items */}
      <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
        <header className="hidden lg:flex justify-between items-center mb-8"> {/* Hide on mobile, show on desktop */}
            <div>
                <h1 className="text-3xl font-bold text-stone-800">{activeCategory?.name || 'Menu'}</h1>
                <p className="text-stone-500 mt-1">{activeCategory?.description || 'Manage your items and categories.'}</p>
            </div>
            <button onClick={() => setItemDrawer({ open: true, editing: null })} className="flex items-center gap-2 bg-amber-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-amber-600 transition-all shadow-sm">
                <Plus size={18}/> Add Item
            </button>
        </header>

        {activeItems.length === 0 ? (
          <div className="text-center py-20 lg:py-32 rounded-xl bg-white border-2 border-dashed border-stone-200">
            <UtensilsCrossed size={32} className="mx-auto text-stone-300"/>
            <h3 className="mt-4 text-lg font-semibold text-stone-700">No items in this category</h3>
            <p className="mt-1 text-sm text-stone-500">Click &quot;Add Item&quot; to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
            {activeItems.map(item => (
              <MenuItemCard 
                key={item.id} 
                item={item} 
                onEdit={() => setItemDrawer({ open: true, editing: item })}
                onStatusChange={(status) => handleUpdateItemStatus(item.id, status)}
                isUpdating={isUpdatingStatus && updatingStatusId === item.id}
              />
            ))}
          </div>
        )}
      </main>
      
      <CategoryModal
        isOpen={categoryModal.open}
        onClose={() => {
          setCategoryError(null);
          setCategoryModal({ open: false });
        }}
        onSubmit={handleCategorySubmit}
        isLoading={isCreatingCategory}
        existingCategoryNames={categories.map(c => c.name)}
        serverError={categoryError}
      />
      {deleteConfirm && (
        <DeleteConfirmModal
          categoryName={deleteConfirm.categoryName}
          isDeleting={isDeletingCategory}
          onConfirm={() => {
            deleteCategory(deleteConfirm.categoryId);
            setDeleteConfirm(null);
          }}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}
      <ItemDrawer
        isOpen={itemDrawer.open}
        onClose={() => {
          setItemError(null);
          setItemDrawer({ open: false, editing: null });
        }}
        onSubmit={handleItemSubmit}
        isLoading={isCreatingItem || isUpdatingItem}
        categories={categories}
        editingItem={itemDrawer.editing}
        defaultCategoryId={activeCategory?.id ?? undefined}
        serverError={itemError}
      />
    </div>
  );
}

export default function VendorMenuPage() {
  return (
    <Suspense fallback={<div className="w-full h-full flex items-center justify-center"><Loader2 className="animate-spin text-amber-500" size={32}/></div>}>
      <VendorMenuPageInner />
    </Suspense>
  );
}
