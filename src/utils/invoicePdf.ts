import { jsPDF } from 'jspdf';
import type { BusinessProfile, CustomerBill, ExpenseEntry, LabourEntry } from '../types';
import { calculateBillTotals, formatDate } from './format';

function pdfMoney(amount: number, symbol: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const pdfSym = symbol === '₹' ? 'Rs. ' : symbol;
  const formatted = Math.abs(safe).toLocaleString('en-IN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${pdfSym}${formatted}` : `${pdfSym}${formatted}`;
}

export function generateInvoicePdfFile(
  bill: CustomerBill,
  profile: BusinessProfile,
  copyMode: 'customer' | 'self' = 'customer',
  linkedLabour: LabourEntry[] = [],
  linkedExpenses: ExpenseEntry[] = []
): File {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const sym = profile.currencySymbol || '₹';
  const totals = calculateBillTotals(bill);

  let y = 16;

  // Header Left: Business Info
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text(profile.businessName || 'Sound System Business', margin, y);

  let leftY = y + 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  if (profile.tagline) {
    doc.text(profile.tagline, margin, leftY);
    leftY += 4.5;
  }

  doc.setTextColor(71, 85, 105);
  if (profile.address) {
    const addrLines = doc.splitTextToSize(profile.address, 105);
    doc.text(addrLines, margin, leftY);
    leftY += addrLines.length * 4.2;
  }
  const contact = [profile.phone ? `Ph: ${profile.phone}` : '', profile.email]
    .filter(Boolean)
    .join(' | ');
  if (contact) {
    doc.text(contact, margin, leftY);
    leftY += 4.5;
  }
  if (profile.gstNumber) {
    doc.setFont('helvetica', 'bold');
    doc.text(`GSTIN: ${profile.gstNumber}`, margin, leftY);
    leftY += 4.5;
  }

  // Header Right: Badge & Meta
  const docTitle = bill.status === 'Quotation' ? 'QUOTATION / ESTIMATE' : 'INVOICE / BILL';
  doc.setFillColor(15, 23, 42);
  const badgeW = 48;
  doc.rect(pageWidth - margin - badgeW, y - 5, badgeW, 7.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(docTitle, pageWidth - margin - badgeW / 2, y, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Bill No: ${bill.invoiceNumber}`, pageWidth - margin, y + 7.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Date: ${formatDate(bill.createdAt)}`, pageWidth - margin, y + 12, { align: 'right' });
  doc.text(
    `${bill.status.toUpperCase()} | ${copyMode === 'self' ? 'SELF COPY' : 'CUSTOMER COPY'}`,
    pageWidth - margin,
    y + 16.5,
    { align: 'right' }
  );

  y = Math.max(leftY, y + 20) + 3;

  // Divider
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  // Customer & Event Box
  const boxH = 24;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(margin, y, contentWidth, boxH, 'FD');

  const midX = margin + contentWidth / 2 + 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('BILL TO (CUSTOMER)', margin + 4, y + 5);
  doc.text('EVENT DETAILS', midX, y + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(bill.customerName || 'Walk-in / Customer Name', margin + 4, y + 10.5);
  doc.text(bill.eventName || bill.eventType || 'Sound System Booking', midX, y + 10.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  if (bill.customerPhone) doc.text(`Ph: ${bill.customerPhone}`, margin + 4, y + 15.5);
  if (bill.customerEmail) doc.text(bill.customerEmail, margin + 4, y + 20);

  doc.text(
    `Type: ${bill.eventType}${bill.eventDate ? ` | Date: ${formatDate(bill.eventDate)}` : ''}`,
    midX,
    y + 15.5
  );
  if (bill.eventVenue) {
    const venueText = doc.splitTextToSize(`Venue: ${bill.eventVenue}`, contentWidth / 2 - 6);
    doc.text(venueText[0] || '', midX, y + 20);
  }

  y += boxH + 6;

  // Table Header
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('#', margin + 3, y + 5.3);
  doc.text('SOUND EQUIPMENT / SERVICE', margin + 10, y + 5.3);
  doc.text('QTY', margin + 115, y + 5.3, { align: 'center' });
  doc.text('DAYS', margin + 132, y + 5.3, { align: 'center' });
  doc.text('RATE', margin + 155, y + 5.3, { align: 'right' });
  doc.text('AMOUNT', pageWidth - margin - 3, y + 5.3, { align: 'right' });
  y += 8;

  // Table Rows
  bill.items.forEach((item, idx) => {
    if (y > 250) {
      doc.addPage();
      y = 16;
    }

    const rowH = 11;
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentWidth, rowH, 'F');
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(String(idx + 1), margin + 3, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    const nameStr = doc.splitTextToSize(item.name || 'Unnamed Item', 96)[0] || '';
    doc.text(nameStr, margin + 10, y + 5.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`${item.category} • ${item.unit}`, margin + 10, y + 9.2);

    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(String(item.qty), margin + 115, y + 6.5, { align: 'center' });
    doc.text(String(item.days), margin + 132, y + 6.5, { align: 'center' });
    doc.text(pdfMoney(item.rate, sym), margin + 155, y + 6.5, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    const lineTotal = (item.qty || 0) * (item.days || 1) * (item.rate || 0);
    doc.text(pdfMoney(lineTotal, sym), pageWidth - margin - 3, y + 6.5, { align: 'right' });

    y += rowH;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, y, pageWidth - margin, y);
  });

  y += 6;
  if (y > 225) {
    doc.addPage();
    y = 16;
  }

  // Notes (Left) & Totals Box (Right)
  const totalsW = 76;
  const totalsX = pageWidth - margin - totalsW;
  let notesY = y;

  if (bill.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text('NOTES', margin, notesY + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const noteLines = doc.splitTextToSize(bill.notes, totalsX - margin - 8);
    doc.text(noteLines, margin, notesY + 9);
    notesY += 9 + noteLines.length * 4;
  }

  const totalRows: { label: string; value: string; bold?: boolean; color?: [number, number, number] }[] = [
    { label: 'Equipment Subtotal', value: pdfMoney(totals.itemsSubtotal, sym) },
  ];
  if (totals.discountAmount > 0) {
    totalRows.push({
      label: `Discount${bill.discountType === 'percent' ? ` (${bill.discountValue}%)` : ''}`,
      value: `-${pdfMoney(totals.discountAmount, sym)}`,
      color: [4, 120, 87],
    });
  }
  if (totals.transportCharge > 0) {
    totalRows.push({ label: 'Transport & Setup', value: pdfMoney(totals.transportCharge, sym) });
  }
  if (bill.taxPercent > 0) {
    totalRows.push({
      label: `GST / Tax (${bill.taxPercent}%)`,
      value: pdfMoney(totals.taxAmount, sym),
    });
  }
  totalRows.push({ label: 'Grand Total', value: pdfMoney(totals.grandTotal, sym), bold: true });
  totalRows.push({
    label: 'Advance / Paid',
    value: pdfMoney(totals.advancePaid, sym),
    color: [4, 120, 87],
  });
  totalRows.push({
    label: 'Balance Due',
    value: pdfMoney(totals.balanceDue, sym),
    bold: true,
    color: totals.balanceDue > 0 ? [225, 29, 72] : [4, 120, 87],
  });

  const totalsBoxH = totalRows.length * 6.5 + 6;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(totalsX, y, totalsW, totalsBoxH, 'FD');

  let ty = y + 6.5;
  totalRows.forEach((r) => {
    doc.setFont('helvetica', r.bold ? 'bold' : 'normal');
    doc.setFontSize(r.bold ? 9.5 : 8.5);
    doc.setTextColor(...(r.color || [51, 65, 85]));
    doc.text(r.label, totalsX + 4, ty);
    doc.text(r.value, totalsX + totalsW - 4, ty, { align: 'right' });
    ty += 6.5;
  });

  y = Math.max(notesY, y + totalsBoxH) + 8;

  // Internal / Self Copy section
  if (copyMode === 'self') {
    const labourTotal = linkedLabour.reduce((s, l) => s + (l.totalAmount || 0), 0);
    const expenseTotal = linkedExpenses.reduce((s, e) => s + (e.amount || 0), 0);
    const netProfit = totals.grandTotal - labourTotal - expenseTotal;

    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(251, 191, 36);
    doc.rect(margin, y, contentWidth, 18, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 53, 15);
    doc.text('INTERNAL / SELF COPY — TALLY & PROFIT SUMMARY', margin + 4, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Bill Total: ${pdfMoney(totals.grandTotal, sym)}   |   Labour: -${pdfMoney(labourTotal, sym)}   |   Expenses: -${pdfMoney(expenseTotal, sym)}   |   Net Profit: ${pdfMoney(netProfit, sym)}`,
      margin + 4,
      y + 12.5
    );
    y += 24;
  }

  // Footer: Terms & Signature
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  if (profile.termsAndConditions) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text('TERMS & CONDITIONS', margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const termLines = doc.splitTextToSize(profile.termsAndConditions, contentWidth - 55);
    doc.text(termLines, margin, y + 4);
  }

  doc.setDrawColor(100, 116, 139);
  doc.line(pageWidth - margin - 45, y + 14, pageWidth - margin, y + 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`For ${profile.businessName}`, pageWidth - margin, y + 18.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('Authorized Signatory', pageWidth - margin, y + 22, { align: 'right' });

  const pdfBlob = doc.output('blob');
  const fileName = `${bill.invoiceNumber}_${copyMode === 'self' ? 'Self' : 'Customer'}.pdf`;
  return new File([pdfBlob], fileName, { type: 'application/pdf' });
}
