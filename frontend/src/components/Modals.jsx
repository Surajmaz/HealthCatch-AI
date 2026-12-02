import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X, Video, Stethoscope, Phone, PhoneOff, VideoOff, FileText,
  ShoppingCart, Pill, Trash2, Plus, Minus, AlertTriangle, Upload
} from 'lucide-react';
import { toast } from '../utils/toast';
import { EMERGENCY_HOTLINES } from '../data/mockData';

function useEscapeKey(onClose) {
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);
}

const modalBackdropStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 9999,
  background: 'rgba(12, 15, 14, 0.64)',
  display: 'grid',
  placeItems: 'center',
  padding: 16,
};

const primaryBtnStyle = {
  height: 40,
  padding: '0 16px',
  borderRadius: 8,
  border: 'none',
  background: 'var(--accent)',
  color: 'var(--accent-fg)',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
};

const secondaryBtnStyle = {
  height: 40,
  padding: '0 16px',
  borderRadius: 8,
  border: '1px solid var(--border-strong)',
  background: 'var(--bg-raised)',
  color: 'var(--text-primary)',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
};

const fieldStyle = {
  width: '100%',
  height: 40,
  borderRadius: 8,
  border: '1px solid var(--border-strong)',
  background: 'var(--input-bg)',
  color: 'var(--text-primary)',
  padding: '0 12px',
  fontSize: 13,
};

// ── Appointment Booking Modal ────────────────────────────────────────────
export function AppointmentBookingModal({ doctor, onClose, onConfirm }) {
  useEscapeKey(onClose);
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [slot, setSlot] = useState('11:00 AM');
  const [type, setType] = useState('video');
  const [reason, setReason] = useState('');

  const slots = ['09:30 AM', '11:00 AM', '02:00 PM', '04:30 PM', '06:00 PM'];

  return (
    <div style={modalBackdropStyle} onClick={onClose} role="dialog" aria-modal="true" aria-label="Book appointment">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 480,
          background: 'var(--bg-card)',
          borderRadius: 16,
          padding: 24,
          border: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-float)',
          color: 'var(--text-primary)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <div>
            <p className="mono" style={{ fontSize: 12, color: 'var(--accent)', margin: 0 }}>Appointment booking</p>
            <h3 style={{ fontSize: 20, fontWeight: 500, marginTop: 4 }}>{doctor.name}</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{doctor.spec} · {doctor.fee}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
            Consultation date
          </label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={fieldStyle} />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
            Available slots
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
            {slots.map((s) => {
              const active = slot === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSlot(s)}
                  className="mono"
                  style={{
                    height: 36,
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border-hairline)'}`,
                    background: active ? 'var(--accent-soft)' : 'var(--bg-raised)',
                    color: active ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
            Consultation mode
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { id: 'video', label: 'Video consult', icon: <Video size={16} strokeWidth={1.5} /> },
              { id: 'clinic', label: 'In clinic', icon: <Stethoscope size={16} strokeWidth={1.5} /> },
            ].map((mode) => {
              const active = type === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setType(mode.id)}
                  style={{
                    flex: 1,
                    height: 40,
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer',
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border-hairline)'}`,
                    background: active ? 'var(--accent-soft)' : 'var(--bg-raised)',
                    color: active ? 'var(--accent)' : 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  {mode.icon}
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
            Reason for visit (optional)
          </label>
          <input
            type="text"
            placeholder="Routine blood pressure review"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={fieldStyle}
          />
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={onClose} style={{ ...secondaryBtnStyle, flex: 1 }}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm({ doctorId: doctor.id, doctorName: doctor.name, date, slot, type, reason })}
            style={{ ...primaryBtnStyle, flex: 2 }}
          >
            Confirm booking
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Telehealth Video Room Modal ──────────────────────────────────────────
export function TelehealthVideoRoomModal({ doctor, onClose, onSaveSummary }) {
  useEscapeKey(onClose);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setCallDuration((d) => d + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    if (onSaveSummary) {
      onSaveSummary({
        id: `v-sum-${Date.now()}`,
        name: `Clinical_Summary_${(doctor?.name || 'Doctor').replace(/\s+/g, '_')}.txt`,
        date: new Date().toISOString().split('T')[0],
        category: 'Prescriptions',
        size: '4 KB',
        summary: `Telehealth visit with ${doctor?.name || 'Dr. Amit Patel'} (${formatTime(callDuration)}). Vitals reviewed; maintain 2.5-3.0 L hydration and 30 min aerobic pacing.`,
      });
    }
    toast('Consultation completed and summary saved to Medical Vault');
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: '#111413',
        color: '#eef1ef',
        display: 'flex',
        flexDirection: 'column',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Telehealth consultation room"
    >
      <div
        style={{
          height: 64,
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(238,241,239,0.08)',
          background: '#151817',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#4cc38a' }} />
          <span style={{ fontSize: 13, fontWeight: 500 }}>Telehealth room</span>
          <span className="mono" style={{ color: '#a0a8a4', fontSize: 12 }}>{formatTime(callDuration)}</span>
        </div>
        <span style={{ fontSize: 13, color: '#a0a8a4' }}>
          With <strong style={{ color: '#eef1ef', fontWeight: 500 }}>{doctor?.name || 'Dr. Amit Patel'}</strong>
        </span>
      </div>

      <div className="hc-telehealth-grid" style={{ flex: 1, padding: 20, overflowY: 'auto' }}>
        <div
          style={{
            position: 'relative',
            minHeight: 320,
            background: '#1b1f1e',
            borderRadius: 16,
            border: '1px solid rgba(238,241,239,0.08)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: '#242928',
              border: '1px solid rgba(238,241,239,0.12)',
              display: 'grid',
              placeItems: 'center',
              marginBottom: 16,
            }}
          >
            <Stethoscope size={32} strokeWidth={1.5} color="#2dd4bf" />
          </div>
          <h3 style={{ fontSize: 20, fontWeight: 500, margin: 0 }}>{doctor?.name || 'Dr. Amit Patel'}</h3>
          <p style={{ color: '#a0a8a4', fontSize: 13, marginTop: 4 }}>{doctor?.spec || 'Specialist'}</p>
          <p className="mono" style={{ color: '#4cc38a', fontSize: 12, marginTop: 12 }}>
            Simulated preview session — audio/video stream active
          </p>

          <div
            style={{
              position: 'absolute',
              bottom: 16,
              right: 16,
              width: 144,
              height: 96,
              borderRadius: 12,
              background: '#111413',
              border: '1px solid rgba(238,241,239,0.14)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <span style={{ fontSize: 12, color: '#a0a8a4' }}>
              {isVideoOff ? 'Camera off' : 'You (preview)'}
            </span>
          </div>
        </div>

        <div
          style={{
            background: '#1b1f1e',
            borderRadius: 16,
            padding: 20,
            border: '1px solid rgba(238,241,239,0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={16} strokeWidth={1.5} color="#a0a8a4" />
            <h4 style={{ fontSize: 15, fontWeight: 500, margin: 0 }}>Consultation notes</h4>
          </div>
          <div
            style={{
              flex: 1,
              background: '#151817',
              borderRadius: 12,
              padding: 16,
              fontSize: 13,
              lineHeight: 1.6,
              color: '#a0a8a4',
              border: '1px solid rgba(238,241,239,0.06)',
            }}
          >
            <p style={{ margin: '0 0 12px' }}>
              <strong style={{ color: '#eef1ef', fontWeight: 500 }}>Assessment:</strong> Routine vitals and daily activity review.
            </p>
            <p style={{ margin: '0 0 12px' }}>
              <strong style={{ color: '#eef1ef', fontWeight: 500 }}>Remarks:</strong> Resting blood pressure within normal limits (118/76 mmHg). Step cadence and hydration targets steady.
            </p>
            <p style={{ margin: '0 0 8px' }}>
              <strong style={{ color: '#eef1ef', fontWeight: 500 }}>Plan:</strong>
            </p>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              <li>Continue 2.5 to 3.0 L daily hydration</li>
              <li>Maintain 30 minutes of moderate aerobic walking</li>
              <li>Follow up in 4 weeks or earlier if symptoms shift</li>
            </ul>
          </div>
          <p style={{ fontSize: 12, color: '#76807c', margin: 0 }}>
            Ending this session saves a consultation summary to your Medical Vault.
          </p>
        </div>
      </div>

      <div
        style={{
          height: 80,
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          borderTop: '1px solid rgba(238,241,239,0.08)',
          background: '#151817',
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={() => setIsMuted(!isMuted)}
          aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          style={{
            width: 44,
            height: 44,
            borderRadius: 8,
            border: '1px solid rgba(238,241,239,0.14)',
            background: isMuted ? '#e5484d' : '#242928',
            color: '#eef1ef',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {isMuted ? <PhoneOff size={18} strokeWidth={1.5} /> : <Phone size={18} strokeWidth={1.5} />}
        </button>
        <button
          type="button"
          onClick={() => setIsVideoOff(!isVideoOff)}
          aria-label={isVideoOff ? 'Enable camera' : 'Disable camera'}
          style={{
            width: 44,
            height: 44,
            borderRadius: 8,
            border: '1px solid rgba(238,241,239,0.14)',
            background: isVideoOff ? '#e5484d' : '#242928',
            color: '#eef1ef',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {isVideoOff ? <VideoOff size={18} strokeWidth={1.5} /> : <Video size={18} strokeWidth={1.5} />}
        </button>
        <button
          type="button"
          onClick={handleEndCall}
          style={{
            padding: '0 20px',
            height: 44,
            borderRadius: 8,
            border: 'none',
            background: '#e5484d',
            color: '#ffffff',
            fontWeight: 500,
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          End consultation
        </button>
      </div>
    </div>
  );
}

// ── Shopping Cart Drawer ─────────────────────────────────────────────────
export function ShoppingCartDrawer({ cart, onClose, onUpdateQty, onRemove, onCheckout }) {
  useEscapeKey(onClose);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + tax;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(12, 15, 14, 0.56)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Health Marketplace cart"
    >
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 420,
          height: '100%',
          background: 'var(--bg-card)',
          borderLeft: '1px solid var(--border-hairline)',
          boxShadow: 'var(--shadow-float)',
          display: 'flex',
          flexDirection: 'column',
          color: 'var(--text-primary)',
        }}
      >
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingCart size={18} strokeWidth={1.5} style={{ color: 'var(--text-secondary)' }} />
            <h3 style={{ fontSize: 16, fontWeight: 500, margin: 0 }}>Marketplace cart</h3>
            <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {cart.reduce((a, b) => a + b.qty, 0)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 0', color: 'var(--text-secondary)' }}>
              <ShoppingCart size={28} strokeWidth={1.5} style={{ margin: '0 auto 12px', color: 'var(--text-muted)' }} />
              <p style={{ fontSize: 14, fontWeight: 500, margin: 0 }}>Your cart is empty</p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                Add supplements or monitoring devices from the marketplace
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  gap: 12,
                  padding: 12,
                  borderRadius: 12,
                  background: 'var(--bg-page)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 8,
                    background: 'var(--bg-raised)',
                    display: 'grid',
                    placeItems: 'center',
                    color: 'var(--text-secondary)',
                    flexShrink: 0,
                  }}
                >
                  <Pill size={18} strokeWidth={1.5} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 500, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.title}
                  </h4>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>{item.shop}</p>
                  <p className="mono" style={{ fontSize: 13, color: 'var(--text-primary)', margin: '6px 0 0' }}>
                    ₹{(item.price * item.qty).toLocaleString()}
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Remove ${item.title}`}
                    style={{ background: 'none', border: 'none', color: 'var(--negative)', cursor: 'pointer', padding: 2 }}
                  >
                    <Trash2 size={15} strokeWidth={1.5} />
                  </button>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      background: 'var(--bg-raised)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: 6,
                      padding: '2px 6px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, -1)}
                      aria-label="Decrease quantity"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-primary)', padding: 2 }}
                    >
                      <Minus size={12} strokeWidth={1.5} />
                    </button>
                    <span className="mono" style={{ fontSize: 12, minWidth: 16, textAlign: 'center' }}>{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, 1)}
                      aria-label="Increase quantity"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-primary)', padding: 2 }}
                    >
                      <Plus size={12} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div style={{ padding: 20, borderTop: '1px solid var(--border-hairline)', background: 'var(--bg-page)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>
              <span>Subtotal</span>
              <span className="mono">₹{subtotal.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              <span>Estimated 5% GST</span>
              <span className="mono">₹{tax.toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 500, marginBottom: 16 }}>
              <span>Total</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>₹{total.toLocaleString()}</span>
            </div>
            <button type="button" onClick={onCheckout} style={{ ...primaryBtnStyle, width: '100%', height: 44 }}>
              Place demo order
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ── Emergency SOS Hotlines Modal ─────────────────────────────────────────
export function SOSModal({ onClose }) {
  useEscapeKey(onClose);

  return (
    <div style={modalBackdropStyle} onClick={onClose} role="dialog" aria-modal="true" aria-label="Emergency crisis hotlines">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 460,
          background: 'var(--bg-card)',
          borderRadius: 16,
          padding: 24,
          border: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-float)',
          color: 'var(--text-primary)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: 'var(--negative-soft)',
                color: 'var(--negative)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <AlertTriangle size={18} strokeWidth={1.5} />
            </div>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 500, margin: 0 }}>Emergency crisis hotlines</h3>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '2px 0 0' }}>Tap a hotline to dial directly</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency dialog"
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
          {EMERGENCY_HOTLINES.map((line) => (
            <a
              key={line.num}
              href={`tel:${line.num.replace(/[^0-9]/g, '')}`}
              onClick={() => toast(`Dialing ${line.num}`)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                borderRadius: 10,
                textDecoration: 'none',
                background: 'var(--bg-page)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div>
                <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>{line.country}</p>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '2px 0 0' }}>{line.desc}</p>
              </div>
              <span
                className="mono"
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: 'var(--negative)',
                  padding: '4px 10px',
                  borderRadius: 6,
                  background: 'var(--negative-soft)',
                }}
              >
                {line.num}
              </span>
            </a>
          ))}
        </div>

        <button type="button" onClick={onClose} style={{ ...secondaryBtnStyle, width: '100%' }}>
          Close
        </button>
      </motion.div>
    </div>
  );
}

// ── Add Medication Modal ─────────────────────────────────────────────────
export function AddMedicationModal({ onClose, onAdd }) {
  useEscapeKey(onClose);
  const [name, setName] = useState('');
  const [time, setTime] = useState('Morning (08:00 AM)');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({ id: Date.now(), name: name.trim(), time, taken: false });
    onClose();
  };

  return (
    <div style={modalBackdropStyle} onClick={onClose} role="dialog" aria-modal="true" aria-label="Add medication">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 420,
          background: 'var(--bg-card)',
          borderRadius: 16,
          padding: 24,
          border: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-float)',
          color: 'var(--text-primary)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 18, fontWeight: 500, margin: 0 }}>Add medication</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
              Medication or supplement
            </label>
            <input
              type="text"
              placeholder="Omega-3 1000mg"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={fieldStyle}
              autoFocus
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
              Schedule
            </label>
            <select value={time} onChange={(e) => setTime(e.target.value)} style={{ ...fieldStyle, cursor: 'pointer' }}>
              <option>Morning (08:00 AM)</option>
              <option>With lunch (01:00 PM)</option>
              <option>Evening (06:00 PM)</option>
              <option>Before bed (10:00 PM)</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={onClose} style={{ ...secondaryBtnStyle, flex: 1 }}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              style={{ ...primaryBtnStyle, flex: 1, opacity: name.trim() ? 1 : 0.45 }}
            >
              Save dose
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ── Add Vault Document Modal (Supports real file selection) ──────────────
export function AddDocumentModal({ onClose, onAdd }) {
  useEscapeKey(onClose);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Lab Reports');
  const [sizeLabel, setSizeLabel] = useState('420 KB');
  const [summary, setSummary] = useState('');

  const handleFilePick = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!title.trim()) setTitle(picked.name);
    const kb = Math.max(1, Math.round(picked.size / 1024));
    setSizeLabel(kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      id: `v-${Date.now()}`,
      name: title.trim(),
      date: new Date().toISOString().split('T')[0],
      category,
      size: sizeLabel,
      summary: summary.trim() || `Logged under ${category} in browser record vault.`,
    });
    onClose();
  };

  return (
    <div style={modalBackdropStyle} onClick={onClose} role="dialog" aria-modal="true" aria-label="Add document">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 420,
          background: 'var(--bg-card)',
          borderRadius: 16,
          padding: 24,
          border: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-float)',
          color: 'var(--text-primary)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 18, fontWeight: 500, margin: 0 }}>Add medical record</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                height: 44,
                borderRadius: 8,
                border: '1px dashed var(--border-strong)',
                background: 'var(--bg-page)',
                color: 'var(--text-secondary)',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <Upload size={16} strokeWidth={1.5} />
              <span>Attach local file (optional)</span>
              <input type="file" accept=".pdf,image/*,.txt" onChange={handleFilePick} style={{ display: 'none' }} />
            </label>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
              Document title
            </label>
            <input
              type="text"
              placeholder="Lipid_Panel_Nov2026.pdf"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={fieldStyle}
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
              Category
            </label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ ...fieldStyle, cursor: 'pointer' }}>
              <option>Lab Reports</option>
              <option>Prescriptions</option>
              <option>Vaccines</option>
            </select>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
              Clinical note (optional)
            </label>
            <input
              type="text"
              placeholder="Fasting morning blood draw"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              style={fieldStyle}
            />
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={onClose} style={{ ...secondaryBtnStyle, flex: 1 }}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              style={{ ...primaryBtnStyle, flex: 1, opacity: title.trim() ? 1 : 0.45 }}
            >
              Save record
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ── Comments Drawer ──────────────────────────────────────────────────────
export function CommentsDrawer({ post, onClose, onAddComment }) {
  useEscapeKey(onClose);
  const [commentText, setCommentText] = useState('');
  const [commentsList, setCommentsList] = useState([
    { id: 1, user: 'Dr. Sneha Roy', text: 'Steady consistency matters most. Keep tracking your recovery.', time: '10m ago' },
    { id: 2, user: 'Alex Morgan', text: 'Hydrating before morning walks made a clear difference for me too.', time: '5m ago' },
  ]);

  const submitComment = () => {
    if (!commentText.trim()) return;
    setCommentsList((prev) => [...prev, { id: Date.now(), user: 'You', text: commentText.trim(), time: 'Just now' }]);
    if (onAddComment) onAddComment();
    setCommentText('');
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(12, 15, 14, 0.56)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Post comments"
    >
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 420,
          height: '100%',
          background: 'var(--bg-card)',
          borderLeft: '1px solid var(--border-hairline)',
          display: 'flex',
          flexDirection: 'column',
          color: 'var(--text-primary)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h4 style={{ fontSize: 16, fontWeight: 500, margin: 0 }}>
              Comments <span className="mono" style={{ color: 'var(--text-muted)', fontSize: 13 }}>({commentsList.length})</span>
            </h4>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '2px 0 0' }}>Post by {post?.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {commentsList.map((c) => (
            <div
              key={c.id}
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--bg-page)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>{c.user}</span>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.time}</span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>{c.text}</p>
            </div>
          ))}
        </div>

        <div style={{ padding: 16, borderTop: '1px solid var(--border-hairline)', display: 'flex', gap: 8 }}>
          <input
            type="text"
            placeholder="Write a reply"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitComment();
            }}
            style={{ ...fieldStyle, flex: 1 }}
          />
          <button type="button" onClick={submitComment} style={primaryBtnStyle}>
            Reply
          </button>
        </div>
      </motion.div>
    </div>
  );
}
