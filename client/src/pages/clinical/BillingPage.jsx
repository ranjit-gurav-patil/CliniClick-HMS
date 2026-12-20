import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { IndianRupee, Printer } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { BrandLogo } from '../../components/brand/BrandLogo.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';

export function BillingPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const branding = useSelector((state) => state.ui.branding);
  const canCollect = ['SUPERADMIN', 'HOSPITAL_ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'].includes(user?.role);

  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', method: 'UPI', referenceNumber: '' });
  const [saving, setSaving] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/clinical/bills');
      setBills(res.data?.data?.bills || []);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: getApiErrorMessage(err) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePay = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    setSaving(true);
    try {
      const res = await api.post(`/clinical/bills/${payTarget._id}/pay`, {
        amount: Number(payForm.amount),
        method: payForm.method,
        referenceNumber: payForm.referenceNumber,
      });
      dispatch(addToast({ type: 'success', title: 'Payment Received', message: res.data?.message }));
      const paidBillId = payTarget._id;
      setPayTarget(null);
      await load();
      const rec = await api.get(`/clinical/bills/${paidBillId}/receipt`);
      setReceiptData(rec.data?.data);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Payment Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  const openReceipt = async (billId) => {
    try {
      const res = await api.get(`/clinical/bills/${billId}/receipt`);
      setReceiptData(res.data?.data);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: getApiErrorMessage(err) }));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="no-print">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Payments & Receipts</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
          Bills & Receipts
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          View invoices with doctor discounts applied, collect fees, and print receipts with your hospital logo.
        </p>
      </div>

      {/* Printable Receipt */}
      {receiptData?.bill && (
        <Card className="print-only-sheet border-brand-300 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <BrandLogo size="sm" branding={branding} preferHospitalLogo={branding?.hasCustomLogo} />
            <div className="text-right text-xs text-slate-600">
              <p className="font-extrabold text-slate-900 text-sm">PAYMENT RECEIPT / INVOICE</p>
              <p className="font-mono">{receiptData.bill.billNumber}</p>
              <p>{new Date(receiptData.bill.createdAt).toLocaleDateString('en-IN')}</p>
            </div>
          </div>

          <div className="text-xs grid sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <div>
              <p><strong>Patient:</strong> {receiptData.bill.patient?.firstName} {receiptData.bill.patient?.lastName === '-' ? '' : receiptData.bill.patient?.lastName}</p>
              <p><strong>MRN:</strong> {receiptData.bill.patient?.mrn}</p>
            </div>
            <div className="sm:text-right">
              <p><strong>Department:</strong> {receiptData.bill.sourceModule}</p>
              <p><strong>Status:</strong> {receiptData.bill.status}</p>
            </div>
          </div>

          <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="py-2 px-3 text-left">Description</th>
                <th className="py-2 px-3 text-right">Qty</th>
                <th className="py-2 px-3 text-right">Rate</th>
                <th className="py-2 px-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(receiptData.bill.items || []).map((it, i) => (
                <tr key={i}>
                  <td className="py-2 px-3">{it.description}</td>
                  <td className="py-2 px-3 text-right">{it.quantity}</td>
                  <td className="py-2 px-3 text-right">₹{it.unitPrice}</td>
                  <td className="py-2 px-3 text-right font-semibold">₹{it.total}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs space-y-1 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span>₹{receiptData.bill.subtotal}</span></div>
            {receiptData.bill.discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Doctor Discount {receiptData.bill.discountBy ? `(${receiptData.bill.discountBy})` : ''}</span>
                <span>−₹{receiptData.bill.discount}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-extrabold text-slate-900 border-t border-slate-200 pt-1.5">
              <span>Net Payable</span><span>₹{receiptData.bill.totalAmount}</span>
            </div>
            <div className="flex justify-between text-slate-600"><span>Paid</span><span>₹{receiptData.bill.paidAmount}</span></div>
            <div className="flex justify-between font-bold text-rose-700"><span>Balance</span><span>₹{receiptData.bill.balanceAmount}</span></div>
          </div>

          <div className="flex justify-end gap-2 pt-2 no-print">
            <Button variant="secondary" size="sm" onClick={() => setReceiptData(null)}>Close</Button>
            <Button size="sm" icon={Printer} onClick={() => window.print()}>Print Receipt</Button>
          </div>
        </Card>
      )}

      <Card padding="p-0" className="overflow-hidden no-print">
        {loading ? (
          <Spinner label="Loading invoices..." />
        ) : bills.length === 0 ? (
          <EmptyState title="No invoices yet" description="Bills from doctor consultations and discharges will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Invoice</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bills.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 text-xs">
                      <p className="font-mono font-bold text-slate-900">{b.billNumber}</p>
                      <p className="text-slate-500">{b.sourceModule}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <p className="font-semibold text-slate-900">{b.patient?.firstName} {b.patient?.lastName === '-' ? '' : b.patient?.lastName}</p>
                      <p className="text-slate-500">{b.patient?.mrn}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {b.discount > 0 ? (
                        <Badge tone="emerald">−₹{b.discount}</Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 text-xs">₹{b.totalAmount}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-rose-700 text-xs">₹{b.balanceAmount}</td>
                    <td className="py-3.5 px-4">
                      <Badge tone={b.status === 'PAID' ? 'emerald' : b.status === 'PARTIAL' ? 'amber' : 'rose'}>{b.status}</Badge>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex gap-1.5">
                        {canCollect && b.balanceAmount > 0 && (
                          <Button
                            size="sm"
                            icon={IndianRupee}
                            onClick={() => {
                              setPayTarget(b);
                              setPayForm({ amount: String(b.balanceAmount), method: 'UPI', referenceNumber: '' });
                            }}
                          >
                            Collect
                          </Button>
                        )}
                        <Button size="sm" variant="secondary" icon={Printer} onClick={() => openReceipt(b._id)}>
                          Print
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={Boolean(payTarget)} onClose={() => setPayTarget(null)} title={`Collect Payment — ${payTarget?.billNumber || ''}`}>
        <form onSubmit={handlePay} className="space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between">
            <span>Pending Balance</span>
            <strong>₹{payTarget?.balanceAmount ?? 0}</strong>
          </div>
          <Input label="Amount Received (₹)" type="number" min="1" max={payTarget?.balanceAmount} required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
          <Select label="Payment Method" value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
            <option value="CASH">Cash</option>
            <option value="UPI">UPI / QR</option>
            <option value="CARD">Debit / Credit Card</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="INSURANCE">Insurance</option>
          </Select>
          <Input label="Reference / UPI ID (optional)" value={payForm.referenceNumber} onChange={(e) => setPayForm({ ...payForm, referenceNumber: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPayTarget(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Record Payment & Print</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
