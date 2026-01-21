
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ReceiptItem } from '../types';
import { Trash2, Edit3, Save, X, Filter, ChevronDown, ChevronUp, CheckSquare, Square, GripVertical, Download, FileSpreadsheet } from 'lucide-react';

interface SpreadsheetProps {
  data: ReceiptItem[];
  onUpdate: (updatedItem: ReceiptItem) => void;
  onDelete: (id: string) => void;
  onBulkDelete: (ids: string[]) => void;
}

const DEFAULT_WIDTHS: Record<string, number> = {
  checkbox: 50,
  date: 120,
  ticketNo: 120,
  item: 200,
  gross: 100,
  tare: 100,
  net: 100,
  price: 100,
  amount: 120,
  category: 120,
  actions: 100
};

const COLUMN_KEYS = ['checkbox', 'date', 'ticketNo', 'item', 'gross', 'tare', 'net', 'price', 'amount', 'category', 'actions'];

const Spreadsheet: React.FC<SpreadsheetProps> = ({ data, onUpdate, onDelete, onBulkDelete }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ReceiptItem | null>(null);
  const [sortField, setSortField] = useState<keyof ReceiptItem>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('spreadsheet_column_widths');
    return saved ? JSON.parse(saved) : DEFAULT_WIDTHS;
  });

  const resizingRef = useRef<{ field: string; startX: number; startWidth: number } | null>(null);

  useEffect(() => {
    localStorage.setItem('spreadsheet_column_widths', JSON.stringify(columnWidths));
  }, [columnWidths]);

  const categories = useMemo(() => ['All', ...Array.from(new Set(data.map(item => item.category)))], [data]);

  const handleSort = (field: keyof ReceiptItem) => {
    if (field === sortField) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredData = useMemo(() => {
    let result = [...data];
    
    if (filterCategory !== 'All') {
      result = result.filter(item => item.category === filterCategory);
    }

    return result.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, filterCategory, sortField, sortDirection]);

  const startEdit = (item: ReceiptItem) => {
    setEditingId(item.id);
    setEditForm({ ...item });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm(null);
  };

  const saveEdit = () => {
    if (editForm) {
      onUpdate(editForm);
      setEditingId(null);
      setEditForm(null);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>, field: keyof ReceiptItem) => {
    if (!editForm) return;
    const value = e.target.type === 'number' ? parseFloat(e.target.value) : e.target.value;
    setEditForm({ ...editForm, [field]: value });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredData.length && filteredData.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredData.map(item => item.id)));
    }
  };

  const toggleSelectRow = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const handleBulkDeleteAction = () => {
    onBulkDelete(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const startResizing = (field: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    resizingRef.current = {
      field,
      startX: e.clientX,
      startWidth: columnWidths[field] || DEFAULT_WIDTHS[field]
    };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!resizingRef.current) return;
      const deltaX = moveEvent.clientX - resizingRef.current.startX;
      const newWidth = Math.max(50, resizingRef.current.startWidth + deltaX);
      setColumnWidths(prev => ({
        ...prev,
        [resizingRef.current!.field]: newWidth
      }));
    };

    const handleMouseUp = () => {
      resizingRef.current = null;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'default';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
  };

  const SortIcon = ({ field }: { field: keyof ReceiptItem }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  const exportToCSV = () => {
    if (filteredData.length === 0) {
      alert("No data available to export.");
      return;
    }

    const headers = ['Date', 'Ticket No', 'Item', 'Gross', 'Tare', 'Net', 'Price', 'Amount', 'Category'].join(',');
    const rows = filteredData.map(item => 
      [
        `"${item.date}"`, 
        `"${item.ticketNo}"`, 
        `"${item.item}"`, 
        item.gross, 
        item.tare, 
        item.net, 
        item.price, 
        item.amount, 
        `"${item.category}"`
      ].join(',')
    );
    const csvContent = [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `recycle_ledger_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getWidthSum = (endIndex: number) => {
    return COLUMN_KEYS.slice(0, endIndex).reduce((acc, key) => acc + (columnWidths[key] || DEFAULT_WIDTHS[key]), 0);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-slate-200">
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50/30">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800">
            <Edit3 className="text-blue-600" size={20} />
            Ledger Records
          </h2>
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium animate-in fade-in slide-in-from-left-2">
              <span>{selectedIds.size} selected</span>
              <button 
                onClick={handleBulkDeleteAction}
                className="flex items-center gap-1 ml-2 px-2 py-0.5 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
              >
                <Trash2 size={14} />
                Delete
              </button>
              <button 
                onClick={() => setSelectedIds(new Set())}
                className="p-0.5 hover:bg-blue-200 rounded text-blue-500"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-xl">
            <Filter size={14} className="text-slate-400" />
            <select 
              className="text-sm outline-none bg-transparent cursor-pointer font-medium"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <button 
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-all active:scale-95 font-semibold text-sm"
            title="Download CSV Export"
          >
            <Download size={18} />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200">
        <table className="w-full text-left border-collapse table-fixed" style={{ width: 'max-content', minWidth: '100%' }}>
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider select-none border-b border-slate-200">
              <th className="px-4 py-4 relative group/header" style={{ width: columnWidths.checkbox }}>
                <button 
                  onClick={toggleSelectAll}
                  className="text-slate-400 hover:text-blue-600 transition-colors"
                >
                  {selectedIds.size === filteredData.length && filteredData.length > 0 ? (
                    <CheckSquare size={18} className="text-blue-600" />
                  ) : (
                    <Square size={18} />
                  )}
                </button>
                <div onMouseDown={(e) => startResizing('checkbox', e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 transition-colors z-10" />
              </th>
              {['date', 'ticketNo', 'item', 'gross', 'tare', 'net', 'price', 'amount', 'category'].map((field) => (
                <th key={field} className="px-4 py-4 relative group/header" style={{ width: columnWidths[field] }}>
                  <div className="flex items-center gap-1 cursor-pointer hover:text-slate-900 transition-colors" onClick={() => handleSort(field as keyof ReceiptItem)}>
                    <span className="truncate">{field.replace(/([A-Z])/g, ' $1')}</span>
                    <SortIcon field={field as keyof ReceiptItem} />
                  </div>
                  <div onMouseDown={(e) => startResizing(field, e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize group-hover/header:bg-slate-200 transition-colors z-10 flex items-center justify-center">
                    <GripVertical size={10} className="text-slate-300 opacity-0 group-hover/header:opacity-100" />
                  </div>
                </th>
              ))}
              <th className="px-4 py-4 text-center relative group/header" style={{ width: columnWidths.actions }}>
                <span>Actions</span>
                <div onMouseDown={(e) => startResizing('actions', e)} className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize transition-colors z-10" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredData.map((item) => (
              <tr key={item.id} className={`hover:bg-slate-50/50 transition-colors group ${selectedIds.has(item.id) ? 'bg-blue-50/40' : ''}`}>
                <td className="px-4 py-3">
                  <button onClick={() => toggleSelectRow(item.id)} className="text-slate-300 hover:text-blue-600 transition-colors">
                    {selectedIds.has(item.id) ? <CheckSquare size={18} className="text-blue-600" /> : <Square size={18} />}
                  </button>
                </td>
                {editingId === item.id ? (
                  <>
                    <td className="px-2 py-2"><input className="w-full p-2 border rounded-lg text-xs" value={editForm?.date} onChange={(e) => handleInputChange(e, 'date')} /></td>
                    <td className="px-2 py-2"><input className="w-full p-2 border rounded-lg text-xs font-mono" value={editForm?.ticketNo} onChange={(e) => handleInputChange(e, 'ticketNo')} /></td>
                    <td className="px-2 py-2"><input className="w-full p-2 border rounded-lg text-xs font-medium" value={editForm?.item} onChange={(e) => handleInputChange(e, 'item')} /></td>
                    <td className="px-2 py-2"><input className="w-full p-2 border rounded-lg text-xs text-right" type="number" value={editForm?.gross} onChange={(e) => handleInputChange(e, 'gross')} /></td>
                    <td className="px-2 py-2"><input className="w-full p-2 border rounded-lg text-xs text-right" type="number" value={editForm?.tare} onChange={(e) => handleInputChange(e, 'tare')} /></td>
                    <td className="px-2 py-2"><input className="w-full p-2 border rounded-lg text-xs text-right font-bold text-blue-600" type="number" value={editForm?.net} onChange={(e) => handleInputChange(e, 'net')} /></td>
                    <td className="px-2 py-2"><input className="w-full p-2 border rounded-lg text-xs text-right" type="number" step="0.001" value={editForm?.price} onChange={(e) => handleInputChange(e, 'price')} /></td>
                    <td className="px-2 py-2"><input className="w-full p-2 border rounded-lg text-xs text-right font-bold" type="number" step="0.01" value={editForm?.amount} onChange={(e) => handleInputChange(e, 'amount')} /></td>
                    <td className="px-2 py-2"><input className="w-full p-2 border rounded-lg text-xs" value={editForm?.category} onChange={(e) => handleInputChange(e, 'category')} /></td>
                    <td className="px-4 py-2 flex items-center justify-center gap-2">
                      <button onClick={saveEdit} className="p-2 text-white bg-green-500 hover:bg-green-600 rounded-lg shadow-sm active:scale-90"><Save size={16} /></button>
                      <button onClick={cancelEdit} className="p-2 text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-lg active:scale-90"><X size={16} /></button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-4 py-4 text-xs font-medium text-slate-600 truncate">{item.date}</td>
                    <td className="px-4 py-4 text-xs font-mono text-slate-400 truncate">#{item.ticketNo}</td>
                    <td className="px-4 py-4 text-xs font-bold text-slate-800 truncate">{item.item}</td>
                    <td className="px-4 py-4 text-xs text-right text-slate-500 tabular-nums">{item.gross.toFixed(2)}</td>
                    <td className="px-4 py-4 text-xs text-right text-slate-500 tabular-nums">{item.tare.toFixed(2)}</td>
                    <td className="px-4 py-4 text-xs text-right font-bold text-blue-600 tabular-nums">{item.net.toFixed(2)}</td>
                    <td className="px-4 py-4 text-xs text-right text-slate-500 tabular-nums">${item.price.toFixed(3)}</td>
                    <td className="px-4 py-4 text-sm text-right font-black text-slate-900 tabular-nums">${item.amount.toFixed(2)}</td>
                    <td className="px-4 py-4">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] font-black uppercase tracking-widest block w-fit">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => startEdit(item)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg active:scale-90"><Edit3 size={16} /></button>
                      <button onClick={() => onDelete(item.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg active:scale-90"><Trash2 size={16} /></button>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-slate-200">
             <tr className="bg-slate-50/80 font-bold">
                <td colSpan={8} className="px-4 py-6 text-right text-slate-400 uppercase text-[10px] tracking-[0.2em]" style={{ width: getWidthSum(8) }}>
                  Summary Total Payout
                </td>
                <td className="px-4 py-6 text-right text-blue-700 font-black text-xl tabular-nums shadow-[-1px_0_0_rgba(0,0,0,0.05)]" style={{ width: columnWidths.amount }}>
                  ${filteredData.reduce((sum: number, item: ReceiptItem) => sum + item.amount, 0).toFixed(2)}
                </td>
                <td colSpan={2} className="bg-slate-50/80"></td>
             </tr>
          </tfoot>
        </table>
      </div>
      {filteredData.length === 0 && (
        <div className="p-20 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center text-slate-300">
            <FileSpreadsheet size={32} />
          </div>
          <div>
            <p className="text-slate-800 font-bold">Your ledger is empty</p>
            <p className="text-slate-400 text-sm">Scan a receipt or upload a file to populate the records.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Spreadsheet;
