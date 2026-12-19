import { CalendarDays, Download, ReceiptText, User, X, Zap } from 'lucide-react';

export type ReceiptRecord = {
  _id: string;
  month: string;
  paidDate: string;
  paidBy: string;
  electricityPrevious: number;
  electricityCurrent: number;
  electricityUnits: number;
  perUnit: number;
  electricityCost: number;
  trash: number;
  water: number;
  rent: number;
  other: number;
  total: number;
};

type ChargeRow = {
  label: string;
  value: string;
};

const formatNum = (n: number) => Number(n || 0).toLocaleString('en-IN');
const formatMoney = (n: number) => `रु ${formatNum(n)}`;

function getChargeRows(record: ReceiptRecord): ChargeRow[] {
  const rows: ChargeRow[] = [
    { label: 'Rent', value: formatMoney(record.rent) },
    { label: 'Trash', value: formatMoney(record.trash) },
  ];
  if (Number(record.water || 0) > 0) {
    rows.push({ label: 'Water', value: formatMoney(record.water) });
  }
  if (Number(record.other || 0) > 0) {
    rows.push({ label: 'Other', value: formatMoney(record.other) });
  }
  return rows;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number],
) {
  const radii = typeof r === 'number' ? [r, r, r, r] : r;
  const [tl, tr, br, bl] = radii;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function drawKeyValue(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  leftX: number,
  rightX: number,
  y: number,
  labelColor = '#64748b',
  valueColor = '#0f172a',
  valueFont = '600 13px "DM Sans", sans-serif',
) {
  ctx.textAlign = 'left';
  ctx.font = '500 13px "DM Sans", sans-serif';
  ctx.fillStyle = labelColor;
  ctx.fillText(label, leftX, y);

  ctx.textAlign = 'right';
  ctx.font = valueFont;
  ctx.fillStyle = valueColor;
  ctx.fillText(value, rightX, y);
}

function downloadReceiptImage(record: ReceiptRecord) {
  const chargeRows = getChargeRows(record);
  const formattedDate = new Date(record.paidDate).toLocaleDateString('en-US');

  const scale = 2;
  const outerPad = 20;
  const cardW = 380;
  const width = cardW + outerPad * 2;

  const headerH = 112;
  const elecBoxH = 148;
  const chargesH = chargeRows.length * 28 + 16;
  const totalH = 68;
  const cardH = headerH + 20 + elecBoxH + 16 + chargesH + 14 + totalH + 16;
  const height = cardH + outerPad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);

  // Outer soft background
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, width, height);

  // Card shadow & body
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.10)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, outerPad, outerPad, cardW, cardH, 16);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  roundRect(ctx, outerPad, outerPad, cardW, cardH, 16);
  ctx.stroke();

  // Header gradient
  const grad = ctx.createLinearGradient(outerPad, outerPad, outerPad + cardW, outerPad + headerH);
  grad.addColorStop(0, '#183b70');
  grad.addColorStop(1, '#102e5c');
  ctx.fillStyle = grad;
  roundRect(ctx, outerPad, outerPad, cardW, headerH, [16, 16, 0, 0]);
  ctx.fill();

  const innerLeft = outerPad + 24;
  const innerRight = outerPad + cardW - 24;

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '700 10px "DM Sans", sans-serif';
  ctx.fillStyle = '#9db4d8';
  ctx.fillText('RENT PAYMENT RECEIPT', innerLeft, outerPad + 28);

  ctx.font = '800 22px "Manrope", "DM Sans", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(record.month, innerLeft, outerPad + 56);

  ctx.font = '500 12px "DM Sans", sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`Paid by ${record.paidBy}`, innerLeft, outerPad + 86);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(formattedDate, innerRight, outerPad + 86);

  // Electricity box
  const elecY = outerPad + headerH + 20;
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, innerLeft, elecY, cardW - 48, elecBoxH, 12);
  ctx.fill();
  ctx.strokeStyle = '#e8eef6';
  ctx.stroke();

  const boxLeft = innerLeft + 16;
  const boxRight = innerRight - 16;

  ctx.textAlign = 'left';
  ctx.font = '700 10px "DM Sans", sans-serif';
  ctx.fillStyle = '#183b70';
  ctx.fillText('ELECTRICITY', boxLeft, elecY + 22);

  drawKeyValue(ctx, 'Previous reading', String(record.electricityPrevious), boxLeft, boxRight, elecY + 48);
  drawKeyValue(ctx, 'Current reading', String(record.electricityCurrent), boxLeft, boxRight, elecY + 72);
  drawKeyValue(ctx, 'Net units', `${record.electricityUnits} units`, boxLeft, boxRight, elecY + 96);
  drawKeyValue(ctx, 'Rate per unit', formatMoney(record.perUnit), boxLeft, boxRight, elecY + 120);

  // Electricity cost highlight inside bottom of box? Let's place it cleanly
  // Charges section
  let y = elecY + elecBoxH + 24;
  drawKeyValue(
    ctx,
    'Electricity cost',
    formatMoney(record.electricityCost),
    innerLeft,
    innerRight,
    y,
    '#475569',
    '#0f172a',
    '700 13px "DM Sans", sans-serif',
  );
  y += 28;

  chargeRows.forEach((row) => {
    drawKeyValue(ctx, row.label, row.value, innerLeft, innerRight, y, '#475569', '#0f172a');
    y += 28;
  });

  // Dashed divider
  const divY = y + 4;
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(innerLeft, divY);
  ctx.lineTo(innerRight, divY);
  ctx.stroke();
  ctx.restore();

  // Total row
  const totalY = divY + 34;
  ctx.textAlign = 'left';
  ctx.font = '700 14px "DM Sans", sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('Total Paid', innerLeft, totalY);

  ctx.textAlign = 'right';
  ctx.font = '800 24px "Manrope", "DM Sans", sans-serif';
  ctx.fillStyle = '#183b70';
  ctx.fillText(formatMoney(record.total), innerRight, totalY);

  const safeMonth = record.month.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const datePart = record.paidDate.slice(0, 10);
  const link = document.createElement('a');
  link.download = `rent-receipt-${safeMonth}-${datePart}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

type ReceiptModalProps = {
  record: ReceiptRecord;
  onClose: () => void;
};

export default function ReceiptModal({ record, onClose }: ReceiptModalProps) {
  const formattedDate = new Date(record.paidDate).toLocaleDateString('en-US');
  const chargeRows = getChargeRows(record);

  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="modal receipt-modal" role="dialog" aria-modal="true" aria-label="Payment receipt">
        <div className="modal-head receipt-modal-head">
          <div className="receipt-head-title">
            <div className="receipt-head-icon">
              <ReceiptText size={18} />
            </div>
            <div>
              <span className="eyebrow">PAYMENT RECEIPT</span>
              <h2>{record.month} summary</h2>
            </div>
          </div>
          <button className="close" onClick={onClose} aria-label="Close receipt">
            <X />
          </button>
        </div>

        <div className="receipt-card">
          <div className="receipt-banner">
            <div className="receipt-banner-top">
              <span className="receipt-badge">PAID</span>
              <span className="receipt-date">
                <CalendarDays size={13} /> {formattedDate}
              </span>
            </div>
            <strong className="receipt-month">{record.month}</strong>
            <div className="receipt-payer">
              <User size={13} /> {record.paidBy}
            </div>
          </div>

          <div className="receipt-body">
            <div className="receipt-elec-box">
              <div className="receipt-elec-title">
                <Zap size={13} /> ELECTRICITY
              </div>
              <div className="receipt-kv">
                <span>Previous reading</span>
                <strong>{record.electricityPrevious}</strong>
              </div>
              <div className="receipt-kv">
                <span>Current reading</span>
                <strong>{record.electricityCurrent}</strong>
              </div>
              <div className="receipt-kv">
                <span>Net units</span>
                <strong>{record.electricityUnits} units</strong>
              </div>
              <div className="receipt-kv">
                <span>Rate per unit</span>
                <strong>{formatMoney(record.perUnit)}</strong>
              </div>
            </div>

            <div className="receipt-charges">
              <div className="receipt-kv">
                <span>Electricity cost</span>
                <strong>{formatMoney(record.electricityCost)}</strong>
              </div>
              {chargeRows.map((row) => (
                <div key={row.label} className="receipt-kv">
                  <span>{row.label}</span>
                  <strong>{row.value}</strong>
                </div>
              ))}
            </div>

            <div className="receipt-divider" aria-hidden="true" />

            <div className="receipt-total-row">
              <span>Total Paid</span>
              <strong>{formatMoney(record.total)}</strong>
            </div>
          </div>
        </div>

        <div className="receipt-actions">
          <button
            type="button"
            className="primary receipt-download"
            onClick={() => downloadReceiptImage(record)}
          >
            <Download size={16} /> Download receipt
          </button>
        </div>
      </section>
    </div>
  );
}
