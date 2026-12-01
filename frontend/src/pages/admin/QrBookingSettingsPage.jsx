import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  QrCode, Download, Printer, Copy, Check, RefreshCw, Eye, EyeOff,
  Sparkles, ExternalLink, ShieldCheck, Users, Calendar, ArrowRight,
  Smartphone, Share2, Plus, Edit2, Trash2, Search, CheckCircle2,
  Phone, UserCheck
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';

export default function QrBookingSettingsPage() {
  const { settings, updateSettings, staff, updateStaff } = useSalon();

  const [salonToken, setSalonToken] = useState(settings.qrBookingToken || 'aura-kolkata-main');
  const [isActive, setIsActive] = useState(settings.qrBookingActive !== false);
  const [copiedId, setCopiedId] = useState(null);
  const [mainQrDataUrl, setMainQrDataUrl] = useState('');
  const [staffQrMap, setStaffQrMap] = useState({});
  const [searchStaff, setSearchStaff] = useState('');

  // Custom Station Number editing modal/state
  const [editingStaffStation, setEditingStaffStation] = useState(null);
  const [stationInputValue, setStationInputValue] = useState('');

  // Host IP / domain detection: If accessed via localhost, provide LAN IP so phone scan works over Wi-Fi
  const [networkHost, setNetworkHost] = useState(() => {
    return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? '192.168.1.36'
      : window.location.hostname;
  });

  // Uses network host so mobile phone scanners on same Wi-Fi connect directly to this PC
  const protocol = window.location.protocol;
  const port = window.location.port ? `:${window.location.port}` : '';
  const pathname = window.location.pathname;

  // Construct URL using detected network IP or current origin
  const baseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? `${protocol}//${networkHost}${port}${pathname}`
    : `${window.location.origin}${pathname}`;

  const salonBookingUrl = `${baseUrl}#/book-qr/${salonToken}`;

  // Helper to generate a staff member's direct QR booking URL
  const getStaffBookingUrl = (st) => {
    const stationParam = st.stationNumber ? `&station=${encodeURIComponent(st.stationNumber)}` : '';
    return `${baseUrl}#/book-qr/${salonToken}?staff=${st.id}${stationParam}`;
  };

  // Generate QR Code data URLs on token or staff changes
  useEffect(() => {
    const generateAllCodes = async () => {
      try {
        // 1. Generate Main Salon QR Code
        const mainQr = await QRCode.toDataURL(salonBookingUrl, {
          width: 600,
          margin: 2,
          color: {
            dark: '#151922',
            light: '#FAF8F5'
          }
        });
        setMainQrDataUrl(mainQr);

        // 2. Generate Staff-Specific QR Codes for every staff member
        const map = {};
        for (const st of staff) {
          const url = getStaffBookingUrl(st);
          const qr = await QRCode.toDataURL(url, {
            width: 600,
            margin: 2,
            color: {
              dark: '#151922',
              light: '#FAF8F5'
            }
          });
          map[st.id] = qr;
        }
        setStaffQrMap(map);
      } catch (err) {
        console.error('Failed to generate QR codes', err);
      }
    };

    generateAllCodes();
  }, [salonBookingUrl, staff, salonToken]);

  // Toggle QR booking active status
  const handleToggleActive = () => {
    const updated = !isActive;
    setIsActive(updated);
    updateSettings({ qrBookingActive: updated });
  };

  // Regenerate Token
  const handleRegenerateToken = () => {
    if (confirm('Regenerating will update the salon token and refresh all QR codes. Continue?')) {
      const newToken = `aura-${Math.random().toString(36).substring(2, 9)}`;
      setSalonToken(newToken);
      updateSettings({ qrBookingToken: newToken });
    }
  };

  // Copy booking URL to clipboard
  const handleCopyUrl = (urlToCopy, identifier) => {
    navigator.clipboard.writeText(urlToCopy);
    setCopiedId(identifier);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Download QR code PNG
  const handleDownloadPng = (dataUrl, filename) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Save Station / Chair Number for a Staff Member
  const handleSaveStation = (staffId) => {
    updateStaff(staffId, { stationNumber: stationInputValue.trim() });
    setEditingStaffStation(null);
    setStationInputValue('');
  };

  // Print Standalone Luxury Tent Card / Mirror Poster
  const handlePrint = (staffName, stationNo, qrSrc, directUrl, role = '') => {
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) {
      alert('Please allow popups to print the QR code tent card.');
      return;
    }

    const stationLabel = stationNo ? `Station / Mirror #${stationNo}` : 'Stylist Direct Booking';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${staffName} (${stationLabel}) - ${settings.shortName}</title>
          <style>
            @page { size: A4 portrait; margin: 15mm; }
            body {
              font-family: 'Playfair Display', Georgia, serif;
              background-color: #FAF8F5;
              color: #151922;
              margin: 0;
              padding: 40px;
              text-align: center;
              box-sizing: border-box;
            }
            .card {
              border: 3px double #d4af37;
              padding: 50px 40px;
              background: #FFFFFF;
              border-radius: 20px;
              box-shadow: 0 10px 30px rgba(0,0,0,0.05);
              max-width: 550px;
              margin: 0 auto;
            }
            .badge {
              display: inline-block;
              background: #151922;
              color: #d4af37;
              font-size: 11px;
              font-family: sans-serif;
              text-transform: uppercase;
              letter-spacing: 3px;
              padding: 6px 16px;
              border-radius: 50px;
              margin-bottom: 25px;
            }
            h1 {
              font-size: 30px;
              letter-spacing: 3px;
              margin: 0 0 4px 0;
              text-transform: uppercase;
              color: #151922;
            }
            .station-badge {
              display: inline-block;
              background: #FAF8F5;
              border: 1px solid #d4af37;
              color: #151922;
              font-family: sans-serif;
              font-size: 13px;
              font-weight: 700;
              padding: 4px 14px;
              border-radius: 8px;
              margin-top: 8px;
              margin-bottom: 20px;
            }
            p.sub {
              font-family: sans-serif;
              font-size: 13px;
              color: #71717a;
              letter-spacing: 2px;
              text-transform: uppercase;
              margin-bottom: 25px;
            }
            .qr-wrapper {
              background: #FAF8F5;
              padding: 24px;
              border-radius: 16px;
              display: inline-block;
              border: 1px solid #E8DED2;
              margin-bottom: 25px;
            }
            img.qr {
              width: 250px;
              height: 250px;
              display: block;
            }
            .instruction {
              font-family: sans-serif;
              font-size: 15px;
              font-weight: 700;
              color: #151922;
              margin-bottom: 8px;
            }
            .info {
              font-family: sans-serif;
              font-size: 12px;
              color: #8c827a;
              line-height: 1.6;
              margin-bottom: 25px;
            }
            .footer {
              border-top: 1px solid #E8DED2;
              padding-top: 18px;
              font-family: sans-serif;
              font-size: 11px;
              color: #a1a1aa;
              letter-spacing: 1px;
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="badge">${settings.shortName}</div>
            <h1>${staffName}</h1>
            ${stationNo ? `<div class="station-badge">🪞 Station / Chair #${stationNo}</div>` : ''}
            <p class="sub">${role || 'Couture Master Specialist'}</p>
            
            <div class="qr-wrapper">
              <img class="qr" src="${qrSrc}" alt="Scan QR Code" />
            </div>

            <div class="instruction">Scan with Your Camera to Book with ${staffName.split(' ')[0]}</div>
            <div class="info">
              • Pre-selects ${staffName} as your exclusive stylist<br/>
              • View available dates & real-time available time slots<br/>
              • Instant confirmation with zero waiting
            </div>

            <div class="footer">
              ${settings.address}<br/>
              Concierge Hotline: ${settings.phone}
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Filtered staff list for search
  const filteredStaff = staff.filter(s =>
    s.name.toLowerCase().includes(searchStaff.toLowerCase()) ||
    (s.role && s.role.toLowerCase().includes(searchStaff.toLowerCase())) ||
    (s.stationNumber && s.stationNumber.toString().includes(searchStaff))
  );

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Page Heading */}
      <h1 className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-charcoal-900 leading-tight">
        Staff Station QR Code Generator
      </h1>

      {/* Overview Statistics (2 per line on mobile, 4 per line on tablet/desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-sand-200 shadow-sm flex flex-col justify-between sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gold-50 border border-gold-200 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-gold-600" />
          </div>
          <div className="min-w-0">
            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400 truncate">Total Stylists</p>
            <p className="font-serif text-lg sm:text-2xl font-bold text-charcoal-900 truncate">{staff.length} Active Staff</p>
            <p className="text-[9.5px] sm:text-[10px] text-emerald-600 font-semibold mt-0.5 truncate">QRs Ready</p>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-sand-200 shadow-sm flex flex-col justify-between sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600" />
          </div>
          <div className="min-w-0">
            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400 truncate">QR Bookings</p>
            <p className="font-serif text-lg sm:text-2xl font-bold text-charcoal-900 truncate">{settings.qrBookingStats?.bookingsCount || 28}</p>
            <p className="text-[9.5px] sm:text-[10px] text-emerald-600 font-semibold mt-0.5 truncate">Synced</p>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-sand-200 shadow-sm flex flex-col justify-between sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
          </div>
          <div className="min-w-0 w-full">
            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400 truncate">Phone Wi-Fi IP</p>
            <input
              type="text"
              value={networkHost}
              onChange={(e) => setNetworkHost(e.target.value)}
              title="Your PC IP on Wi-Fi router (e.g. 192.168.1.36)"
              className="font-mono text-[11px] sm:text-xs font-bold text-blue-900 bg-blue-50/50 border border-blue-200 px-1.5 py-0.5 rounded w-full mt-0.5"
            />
            <p className="text-[8.5px] sm:text-[9px] text-charcoal-400 mt-0.5 truncate">Wi-Fi Router IP</p>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-sand-200 shadow-sm flex flex-col justify-between sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-charcoal-900 text-white flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5 sm:w-6 sm:h-6 text-gold-400" />
          </div>
          <div className="min-w-0">
            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-500 truncate">Main Reception</p>
            <p className="font-mono text-[11px] sm:text-xs font-bold text-charcoal-900 truncate">{salonToken}</p>
            <button
              onClick={() => handleCopyUrl(salonBookingUrl, 'main')}
              className="text-[9.5px] sm:text-[10px] text-gold-600 font-semibold hover:underline mt-0.5 flex items-center space-x-1"
            >
              <span>{copiedId === 'main' ? 'Copied!' : 'Copy URL'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: ALL STAFF-WISE QR CODES (Cards Grid) */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sand-100 pb-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-charcoal-900">
              Staff & Station QR Codes
            </h2>
          </div>

          {/* Search bar */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search staff or station #..."
              value={searchStaff}
              onChange={(e) => setSearchStaff(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-sand-50 border border-sand-200 rounded-xl text-xs text-charcoal-900 focus:border-gold-500"
            />
          </div>
        </div>

        {/* Staff Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStaff.map((st, idx) => {
            const stQr = staffQrMap[st.id];
            const stUrl = getStaffBookingUrl(st);
            const stationNumber = st.stationNumber || (idx + 1);

            return (
              <div
                key={st.id}
                className="p-5 rounded-2xl border border-sand-200 bg-[#FAF8F5]/50 hover:bg-white hover:border-gold-300 transition-all shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  {/* Staff Header with Photo & Station Badge */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={st.photoUrl || st.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                        alt={st.name}
                        className="w-11 h-11 rounded-full object-cover border-2 border-gold-400 shrink-0 shadow-sm"
                      />
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-charcoal-900 truncate">
                          {st.name}
                        </h4>
                        <p className="text-[10.5px] text-charcoal-500 truncate">
                          {st.role}
                        </p>
                      </div>
                    </div>

                    {/* Station / Mirror Badge */}
                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-charcoal-900 text-gold-400 text-[10px] font-bold tracking-wider uppercase border border-gold-400/30">
                        Station #{stationNumber}
                      </span>
                    </div>
                  </div>

                  {/* QR Image Display */}
                  <div className="p-3.5 bg-white rounded-xl border border-sand-200 shadow-inner flex flex-col items-center my-3 text-center">
                    {stQr ? (
                      <img
                        src={stQr}
                        alt={`${st.name} QR Code`}
                        className="w-40 h-40 object-contain rounded-lg"
                      />
                    ) : (
                      <div className="w-40 h-40 flex items-center justify-center text-xs text-charcoal-400">
                        Generating QR...
                      </div>
                    )}
                    {/* Clear Staff Name & Seat / Station Number Display Below QR */}
                    <div className="mt-2.5 pt-2 border-t border-sand-200 w-full flex flex-col items-center space-y-0.5">
                      <span className="text-xs font-bold text-charcoal-900 font-serif tracking-wide">
                        {st.name}
                      </span>
                      <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-gold-700 bg-gold-50 border border-gold-200/80 px-2 py-0.5 rounded-md">
                        <span>Seat / Station #{stationNumber}</span>
                      </span>
                    </div>
                  </div>

                  {/* Station Edit Row */}
                  <div className="flex items-center justify-between text-[11px] px-1 py-1 text-charcoal-600">
                    <span>Assigned Chair / Mirror:</span>
                    {editingStaffStation === st.id ? (
                      <div className="flex items-center space-x-1">
                        <input
                          type="text"
                          placeholder="e.g. 04"
                          defaultValue={st.stationNumber || stationNumber}
                          onChange={(e) => setStationInputValue(e.target.value)}
                          className="w-16 px-1.5 py-0.5 text-xs border border-gold-400 rounded bg-white"
                        />
                        <button
                          onClick={() => handleSaveStation(st.id)}
                          className="px-2 py-0.5 rounded bg-gold-500 text-charcoal-950 font-bold text-[10px]"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingStaffStation(st.id);
                          setStationInputValue(st.stationNumber || stationNumber);
                        }}
                        className="text-gold-700 font-bold hover:underline flex items-center space-x-1"
                      >
                        <span>Mirror #{stationNumber}</span>
                        <Edit2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Actions: Download, Print, Copy */}
                <div className="pt-3 border-t border-sand-200 mt-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleDownloadPng(stQr, `${st.name}-Station-${stationNumber}-QR.png`)}
                      className="py-2 px-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 font-bold text-[10.5px] uppercase tracking-wider transition flex items-center justify-center space-x-1 shadow-sm"
                    >
                      <Download className="w-3 h-3" />
                      <span>PNG Code</span>
                    </button>

                    <button
                      onClick={() => handlePrint(st.name, stationNumber, stQr, stUrl, st.role)}
                      className="py-2 px-2 rounded-xl bg-charcoal-900 hover:bg-charcoal-800 text-white font-semibold text-[10.5px] uppercase tracking-wider transition flex items-center justify-center space-x-1 shadow-sm"
                    >
                      <Printer className="w-3 h-3 text-gold-400" />
                      <span>Print Stand</span>
                    </button>
                  </div>

                  <button
                    onClick={() => handleCopyUrl(stUrl, st.id)}
                    className="w-full py-1.5 rounded-lg border border-sand-300 text-charcoal-700 hover:bg-white text-[10.5px] font-medium transition flex items-center justify-center space-x-1"
                  >
                    {copiedId === st.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-gold-600" />}
                    <span>{copiedId === st.id ? 'Copied Staff URL' : 'Copy Direct Booking Link'}</span>
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: UNIVERSAL SALON RECEPTION QR (Any Available Staff) */}
      <div className="bg-gradient-to-r from-[#151922] via-[#1a1f2c] to-[#151922] p-8 rounded-3xl text-sand-100 border border-gold-400/40 shadow-xl flex flex-col md:flex-row items-center gap-8">
        <div className="p-4 bg-[#FAF8F5] rounded-2xl border-4 border-gold-400/40 shadow-2xl shrink-0">
          {mainQrDataUrl ? (
            <img
              src={mainQrDataUrl}
              alt="Main Reception QR Code"
              className="w-44 h-44 object-contain rounded-lg"
            />
          ) : (
            <div className="w-44 h-44 flex items-center justify-center text-charcoal-400 text-xs">
              Generating...
            </div>
          )}
        </div>

        <div className="space-y-3 flex-1 text-center md:text-left">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-gold-400/10 border border-gold-400/30 text-gold-400 text-[10px] uppercase font-bold tracking-widest">
            <Sparkles className="w-3 h-3 text-gold-400" />
            <span>Universal QR Stand</span>
          </div>

          <h3 className="font-serif text-2xl font-bold text-white">
            {settings.shortName} Reception & Door Decal QR
          </h3>

          <div className="flex flex-wrap items-center gap-3 pt-2 justify-center md:justify-start">
            <button
              onClick={() => handleDownloadPng(mainQrDataUrl, `${settings.shortName}-Reception-QR.png`)}
              className="px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 font-bold text-xs uppercase tracking-wider transition shadow"
            >
              Download Reception PNG
            </button>
            <button
              onClick={() => handlePrint('Main Reception Stand', '', mainQrDataUrl, salonBookingUrl, 'Universal Client Booking')}
              className="px-4 py-2.5 rounded-xl bg-charcoal-800 hover:bg-charcoal-700 text-white font-semibold text-xs uppercase tracking-wider transition border border-charcoal-700 flex items-center space-x-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-gold-400" />
              <span>Print Reception Poster</span>
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}