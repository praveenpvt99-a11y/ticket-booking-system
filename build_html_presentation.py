"""
Builds er_diagram.html with interactive zoom/pan, export controls, and comprehensive
academic documentation tabs (Legend, Entity Dictionary, Cardinality Table, Relational Schema,
Workflow, and Viva Defense Guide).
"""

import os
import shutil

def build_presentation():
    # Read generated SVG
    with open("er_diagram.svg", "r", encoding="utf-8") as f:
        svg_content = f.read()

    html_template = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ticket Booking System — Chen Notation ER Diagram & Academic DBMS Documentation</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    @media print {{
      .no-print {{ display: none !important; }}
      .print-only {{ display: block !important; }}
      body {{ background: white !important; color: black !important; padding: 0 !important; }}
      .diagram-card {{ border: none !important; box-shadow: none !important; }}
    }}
    .svg-container {{
      overflow: auto;
      max-height: 80vh;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      background-color: #FFFFFF;
      cursor: grab;
      position: relative;
    }}
    .svg-container:active {{
      cursor: grabbing;
    }}
    /* Custom scrollbars */
    ::-webkit-scrollbar {{
      width: 8px;
      height: 8px;
    }}
    ::-webkit-scrollbar-track {{
      background: #F1F5F9;
    }}
    ::-webkit-scrollbar-thumb {{
      background: #94A3B8;
      border-radius: 4px;
    }}
    ::-webkit-scrollbar-thumb:hover {{
      background: #64748B;
    }}
  </style>
</head>
<body class="bg-slate-50 text-slate-900 font-sans antialiased">

  <!-- TOP HEADER NAV -->
  <header class="bg-slate-900 text-white shadow-md sticky top-0 z-50 no-print">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-lg bg-sky-500 flex items-center justify-center font-black text-xl text-white shadow">
          ER
        </div>
        <div>
          <h1 class="text-lg font-bold tracking-tight text-white">Ticket Booking System &bull; Chen Notation ERD</h1>
          <p class="text-xs text-slate-300">Concerts, College Events &amp; Movies | Academic DBMS Submission</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button onclick="zoomIn()" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-semibold transition border border-slate-700 flex items-center gap-1">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg> Zoom In
        </button>
        <button onclick="zoomOut()" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-semibold transition border border-slate-700 flex items-center gap-1">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 12H6"/></svg> Zoom Out
        </button>
        <button onclick="resetZoom()" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-semibold transition border border-slate-700 flex items-center gap-1">
          Reset (1:1)
        </button>
        <button onclick="window.print()" class="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-md text-xs font-semibold transition shadow flex items-center gap-1">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg> Print / PDF
        </button>
        <button onclick="downloadSVG()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-xs font-semibold transition shadow flex items-center gap-1">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg> Download SVG
        </button>
      </div>
    </div>
  </header>

  <!-- NAVIGATION TABS -->
  <div class="bg-white border-b border-slate-200 sticky top-[60px] z-40 shadow-sm no-print">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <nav class="flex space-x-6 overflow-x-auto py-2 text-sm font-medium text-slate-600">
        <button onclick="switchTab('tab-diagram')" id="btn-diagram" class="tab-btn px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 font-bold border border-sky-200">
          1. Chen ER Diagram
        </button>
        <button onclick="switchTab('tab-rules')" id="btn-rules" class="tab-btn px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700">
          2. Academic Rules &amp; Legend
        </button>
        <button onclick="switchTab('tab-relations')" id="btn-relations" class="tab-btn px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700">
          3. Relationships Matrix
        </button>
        <button onclick="switchTab('tab-entities')" id="btn-entities" class="tab-btn px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700">
          4. Entity Dictionary
        </button>
        <button onclick="switchTab('tab-schema')" id="btn-schema" class="tab-btn px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700">
          5. Relational Schema (3NF)
        </button>
        <button onclick="switchTab('tab-workflow')" id="btn-workflow" class="tab-btn px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700">
          6. Booking Workflow &amp; State
        </button>
        <button onclick="switchTab('tab-viva')" id="btn-viva" class="tab-btn px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700">
          7. College Viva Defense
        </button>
      </nav>
    </div>
  </div>

  <!-- MAIN WRAPPER -->
  <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

    <!-- TAB 1: ER DIAGRAM CANVAS -->
    <section id="tab-diagram" class="tab-content block">
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100">
          <div>
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 mr-2">
              Chen (1976) Standard
            </span>
            <span class="text-sm font-semibold text-slate-700">Interactive High-Resolution Vector Canvas</span>
          </div>
          <div class="text-xs text-slate-500">
            Click &amp; Drag to Pan &bull; Use buttons or mouse wheel to Zoom &bull; Fits Standard A3/A4 Print
          </div>
        </div>

        <!-- SVG WRAPPER -->
        <div id="svgWrapper" class="svg-container shadow-inner">
          <div id="svgPanZoom" style="transform-origin: 0 0; transition: transform 0.15s ease-out;">
            {svg_content}
          </div>
        </div>
      </div>
    </section>

    <!-- TAB 2: RULES & LEGEND -->
    <section id="tab-rules" class="tab-content hidden space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

        <!-- Card 1: Chen Symbols -->
        <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 class="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <span class="w-3 h-3 rounded-full bg-purple-600"></span> Chen Notation Graphical Conventions
          </h2>
          <div class="space-y-4">
            <div class="flex items-start gap-4 p-3 rounded-lg bg-sky-50 border border-sky-100">
              <div class="w-24 h-10 rounded bg-[#E0F2FE] border-2 border-[#0284C7] flex items-center justify-center font-bold text-xs text-[#0369A1] shrink-0">
                ENTITY
              </div>
              <div>
                <h3 class="text-sm font-bold text-slate-800">Entity (Rectangle)</h3>
                <p class="text-xs text-slate-600">Represents real-world independent objects: <code>USER</code>, <code>VENUE</code>, <code>EVENT</code>, <code>EVENT_SEAT</code>, <code>RESERVATION</code>, <code>BOOKING</code>, <code>PAYMENT</code>, <code>TICKET</code>.</p>
              </div>
            </div>

            <div class="flex items-start gap-4 p-3 rounded-lg bg-sky-50 border border-sky-100">
              <div class="w-24 h-10 rounded bg-[#E0F2FE] border-2 border-[#0369A1] relative flex items-center justify-center font-bold text-xs text-[#0369A1] shrink-0">
                <span class="absolute inset-0.5 border border-dashed border-[#0369A1] rounded"></span>
                BRIDGE
              </div>
              <div>
                <h3 class="text-sm font-bold text-slate-800">Associative / Bridge Entity (Double/Bordered Rect)</h3>
                <p class="text-xs text-slate-600">Represents M:N resolutions with composite primary keys: <code>RESERVATION_SEATS</code> and <code>BOOKING_SEATS</code>.</p>
              </div>
            </div>

            <div class="flex items-start gap-4 p-3 rounded-lg bg-purple-50 border border-purple-100">
              <div class="w-24 h-10 flex items-center justify-center shrink-0">
                <div class="w-16 h-8 bg-[#F3E8FF] border-2 border-[#7E22CE] transform rotate-45 flex items-center justify-center">
                  <span class="transform -rotate-45 font-bold text-[9px] text-[#6B21A8]">REL</span>
                </div>
              </div>
              <div>
                <h3 class="text-sm font-bold text-slate-800">Relationship (Diamond)</h3>
                <p class="text-xs text-slate-600">Represents active associations between entities: <code>MAKES</code>, <code>HOSTS</code>, <code>HAS</code>, <code>CONTAINS</code>, <code>CONVERTS_TO</code>, <code>GENERATES</code>.</p>
              </div>
            </div>

            <div class="flex items-start gap-4 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div class="w-24 h-10 flex items-center justify-center shrink-0">
                <div class="w-20 h-7 rounded-full bg-white border border-slate-800 flex items-center justify-center text-xs font-semibold text-slate-900">
                  <span class="underline underline-offset-2">key_attr</span>
                </div>
              </div>
              <div>
                <h3 class="text-sm font-bold text-slate-800">Primary Key Attribute (Oval with Underline)</h3>
                <p class="text-xs text-slate-600">Every single primary key attribute in the ER diagram has a solid underline. In composite keys, all component attributes are underlined.</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Card 2: Core Academic Design Invariants -->
        <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 class="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <span class="w-3 h-3 rounded-full bg-amber-500"></span> Crucial Academic DBMS Rules Enforced
          </h2>
          <div class="space-y-3">
            <div class="p-3.5 rounded-lg bg-amber-50 border border-amber-200">
              <div class="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">
                <span>&bull; Rule 1: No Direct USER–BOOKING Relationship</span>
              </div>
              <p class="text-xs text-amber-900 leading-relaxed">
                The database design strictly avoids a direct foreign key from <code>BOOKING</code> to <code>USER</code>. The booking process mandates a temporary reservation first; hence, the user identity is traced transitively through:
                <br><code>BOOKING &rarr; RESERVATION &rarr; USER</code>.
                This prevents orphan bookings and accurately represents the reservation-based lifecycle.
              </p>
            </div>

            <div class="p-3.5 rounded-lg bg-blue-50 border border-blue-200">
              <div class="flex items-center gap-2 text-xs font-bold text-blue-800 uppercase tracking-wider mb-1">
                <span>&bull; Rule 2: 1 : 0..1 Reservation-to-Booking Conversion</span>
              </div>
              <p class="text-xs text-blue-900 leading-relaxed">
                Every reservation converts to <strong>at most one booking</strong>. If the user fails to complete payment within the 5-minute lock window, the reservation transitions to <code>EXPIRED</code> (converting to 0 bookings). Upon successful payment, it converts to exactly 1 booking.
              </p>
            </div>

            <div class="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200">
              <div class="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
                <span>&bull; Rule 3: 1 : M Multi-Payment Support</span>
              </div>
              <p class="text-xs text-emerald-900 leading-relaxed">
                A booking can have multiple payment attempts (failed cards, UPI timeouts, retry attempts). A booking is only finalized when one payment record achieves <code>SUCCESS</code> status.
              </p>
            </div>

            <div class="p-3.5 rounded-lg bg-purple-50 border border-purple-200">
              <div class="flex items-center gap-2 text-xs font-bold text-purple-800 uppercase tracking-wider mb-1">
                <span>&bull; Rule 4: 1 Ticket Corresponding to 1 Booked Seat</span>
              </div>
              <p class="text-xs text-purple-900 leading-relaxed">
                While a booking contains multiple seats, each entry pass (E-Ticket) corresponds to exactly one individual seat with a unique cryptographically signed QR code.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- TAB 3: RELATIONSHIPS MATRIX -->
    <section id="tab-relations" class="tab-content hidden">
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div class="p-5 border-b border-slate-200 bg-slate-50">
          <h2 class="text-lg font-bold text-slate-900">Entity Relationships &amp; Cardinality Multiplicities</h2>
          <p class="text-xs text-slate-500 mt-1">Complete structural verification of all 11 relationship diamonds with min..max participation constraints.</p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider">
                <th class="p-3.5">#</th>
                <th class="p-3.5">Entity 1</th>
                <th class="p-3.5">Relationship Diamond</th>
                <th class="p-3.5">Entity 2</th>
                <th class="p-3.5">Cardinality</th>
                <th class="p-3.5">Min..Max (E1 &rarr; E2)</th>
                <th class="p-3.5">Participation</th>
                <th class="p-3.5">Database Business Rule</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">1</td>
                <td class="p-3.5 font-semibold text-sky-700">USER</td>
                <td class="p-3.5 font-bold text-purple-700">MAKES</td>
                <td class="p-3.5 font-semibold text-sky-700">RESERVATION</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(0, N) &bull; (1, 1)</td>
                <td class="p-3.5">Partial &rarr; Total</td>
                <td class="p-3.5 text-slate-600">A user can make 0 or many reservations; each reservation belongs to exactly 1 user.</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">2</td>
                <td class="p-3.5 font-semibold text-sky-700">EVENT</td>
                <td class="p-3.5 font-bold text-purple-700">HAS (FOR_EVENT)</td>
                <td class="p-3.5 font-semibold text-sky-700">RESERVATION</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(0, N) &bull; (1, 1)</td>
                <td class="p-3.5">Partial &rarr; Total</td>
                <td class="p-3.5 text-slate-600">An event can receive many reservations; each reservation is for exactly 1 event.</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">3</td>
                <td class="p-3.5 font-semibold text-sky-700">VENUE</td>
                <td class="p-3.5 font-bold text-purple-700">HOSTS</td>
                <td class="p-3.5 font-semibold text-sky-700">EVENT</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(0, N) &bull; (1, 1)</td>
                <td class="p-3.5">Partial &rarr; Total</td>
                <td class="p-3.5 text-slate-600">A venue hosts multiple events over time; each event is hosted at exactly 1 venue.</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">4</td>
                <td class="p-3.5 font-semibold text-sky-700">EVENT</td>
                <td class="p-3.5 font-bold text-purple-700">HAS</td>
                <td class="p-3.5 font-semibold text-sky-700">EVENT_SEAT</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(1, N) &bull; (1, 1)</td>
                <td class="p-3.5">Total &rarr; Total</td>
                <td class="p-3.5 text-slate-600">Every event has a layout of allocated seats; each seat belongs strictly to 1 event.</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">5</td>
                <td class="p-3.5 font-semibold text-sky-700">RESERVATION</td>
                <td class="p-3.5 font-bold text-purple-700">CONTAINS</td>
                <td class="p-3.5 font-semibold text-sky-700">RESERVATION_SEATS</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(1, N) &bull; (1, 1)</td>
                <td class="p-3.5">Total &rarr; Total</td>
                <td class="p-3.5 text-slate-600">A reservation holds 1 or more temporary seat locks; each seat item maps to 1 reservation.</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">6</td>
                <td class="p-3.5 font-semibold text-sky-700">EVENT_SEAT</td>
                <td class="p-3.5 font-bold text-purple-700">REFERENCED_BY</td>
                <td class="p-3.5 font-semibold text-sky-700">RESERVATION_SEATS</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(0, N) &bull; (1, 1)</td>
                <td class="p-3.5">Partial &rarr; Total</td>
                <td class="p-3.5 text-slate-600">A seat can be temporarily held across different attempts over time (if prior holds expire).</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">7</td>
                <td class="p-3.5 font-semibold text-sky-700">RESERVATION</td>
                <td class="p-3.5 font-bold text-purple-700">CONVERTS_TO</td>
                <td class="p-3.5 font-semibold text-sky-700">BOOKING</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-blue-700 text-white font-bold">1 : 0..1</span></td>
                <td class="p-3.5 font-mono">(0, 1) &bull; (1, 1)</td>
                <td class="p-3.5">Partial &rarr; Total</td>
                <td class="p-3.5 text-slate-600 font-semibold text-blue-900">At most 1 booking per reservation. Expired reservations convert to 0 bookings.</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">8</td>
                <td class="p-3.5 font-semibold text-sky-700">BOOKING</td>
                <td class="p-3.5 font-bold text-purple-700">CONTAINS</td>
                <td class="p-3.5 font-semibold text-sky-700">BOOKING_SEATS</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(1, N) &bull; (1, 1)</td>
                <td class="p-3.5">Total &rarr; Total</td>
                <td class="p-3.5 text-slate-600">A confirmed booking contains 1 or more seats with frozen historical price records.</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">9</td>
                <td class="p-3.5 font-semibold text-sky-700">EVENT_SEAT</td>
                <td class="p-3.5 font-bold text-purple-700">REFERENCED_BY</td>
                <td class="p-3.5 font-semibold text-sky-700">BOOKING_SEATS</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(0, N) &bull; (1, 1)</td>
                <td class="p-3.5">Partial &rarr; Total</td>
                <td class="p-3.5 text-slate-600">An event seat is permanently referenced by confirmed booking seats.</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">10</td>
                <td class="p-3.5 font-semibold text-sky-700">BOOKING</td>
                <td class="p-3.5 font-bold text-purple-700">HAS</td>
                <td class="p-3.5 font-semibold text-sky-700">PAYMENT</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(1, N) &bull; (1, 1)</td>
                <td class="p-3.5">Total &rarr; Total</td>
                <td class="p-3.5 text-slate-600">Supports multiple payment attempts per booking to handle failed payment retries cleanly.</td>
              </tr>
              <tr class="hover:bg-slate-50">
                <td class="p-3.5 font-bold">11</td>
                <td class="p-3.5 font-semibold text-sky-700">BOOKING</td>
                <td class="p-3.5 font-bold text-purple-700">GENERATES</td>
                <td class="p-3.5 font-semibold text-sky-700">TICKET</td>
                <td class="p-3.5"><span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">1 : M</span></td>
                <td class="p-3.5 font-mono">(1, N) &bull; (1, 1)</td>
                <td class="p-3.5">Total &rarr; Total</td>
                <td class="p-3.5 text-slate-600 font-semibold text-purple-900">A booking generates M tickets, where each individual ticket binds 1:1 to one booked seat.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- TAB 4: ENTITY DATA DICTIONARY -->
    <section id="tab-entities" class="tab-content hidden space-y-6">
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 class="text-lg font-bold text-slate-900 mb-2">Entity Data Dictionary (All 10 Tables)</h2>
        <p class="text-xs text-slate-500 mb-6">Complete physical attribute specifications, nullability, constraints, and relational roles.</p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

          <!-- USER -->
          <div class="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 class="text-sm font-bold text-sky-800 flex items-center justify-between">
              <span>1. USER</span> <span class="text-xs font-mono font-normal text-slate-500">6 Attributes</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-slate-900 underline">user_id (PK)</span> <span class="text-slate-500">SERIAL / INT</span></li>
              <li class="flex justify-between font-mono"><span>name</span> <span class="text-slate-500">VARCHAR(100) NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>email</span> <span class="text-slate-500">VARCHAR(150) UNIQUE</span></li>
              <li class="flex justify-between font-mono"><span>password</span> <span class="text-slate-500">VARCHAR(255) NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>phone</span> <span class="text-slate-500">VARCHAR(20) NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>created_at</span> <span class="text-slate-500">TIMESTAMP DEFAULT NOW()</span></li>
            </ul>
          </div>

          <!-- VENUE -->
          <div class="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 class="text-sm font-bold text-sky-800 flex items-center justify-between">
              <span>2. VENUE</span> <span class="text-xs font-mono font-normal text-slate-500">5 Attributes</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-slate-900 underline">venue_id (PK)</span> <span class="text-slate-500">SERIAL / INT</span></li>
              <li class="flex justify-between font-mono"><span>venue_name</span> <span class="text-slate-500">VARCHAR(150) NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>address</span> <span class="text-slate-500">VARCHAR(255) NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>city</span> <span class="text-slate-500">VARCHAR(100) NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>capacity</span> <span class="text-slate-500">INT CHECK (>0)</span></li>
            </ul>
          </div>

          <!-- EVENT -->
          <div class="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 class="text-sm font-bold text-sky-800 flex items-center justify-between">
              <span>3. EVENT</span> <span class="text-xs font-mono font-normal text-slate-500">8 Attributes</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-slate-900 underline">event_id (PK)</span> <span class="text-slate-500">SERIAL / INT</span></li>
              <li class="flex justify-between font-mono"><span>title</span> <span class="text-slate-500">VARCHAR(200) NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>description</span> <span class="text-slate-500">TEXT NULL</span></li>
              <li class="flex justify-between font-mono"><span>event_date</span> <span class="text-slate-500">DATE NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>start_time</span> <span class="text-slate-500">TIME NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>end_time</span> <span class="text-slate-500">TIME NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>event_type</span> <span class="text-slate-500">CHECK (CONCERT, COLLEGE, MOVIE)</span></li>
              <li class="flex justify-between font-mono"><span>status</span> <span class="text-slate-500">CHECK (SCHEDULED, ACTIVE, ...)</span></li>
            </ul>
          </div>

          <!-- EVENT_SEAT -->
          <div class="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 class="text-sm font-bold text-sky-800 flex items-center justify-between">
              <span>4. EVENT_SEAT</span> <span class="text-xs font-mono font-normal text-slate-500">5 Attributes</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-slate-900 underline">event_seat_id (PK)</span> <span class="text-slate-500">SERIAL / INT</span></li>
              <li class="flex justify-between font-mono"><span>seat_number</span> <span class="text-slate-500">VARCHAR(20) NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>seat_type</span> <span class="text-slate-500">VIP / PREMIUM / STANDARD</span></li>
              <li class="flex justify-between font-mono"><span>price</span> <span class="text-slate-500">DECIMAL(10,2) CHECK (>=0)</span></li>
              <li class="flex justify-between font-mono"><span>status</span> <span class="text-slate-500">AVAILABLE / RESERVED / BOOKED</span></li>
            </ul>
          </div>

          <!-- RESERVATION -->
          <div class="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 class="text-sm font-bold text-sky-800 flex items-center justify-between">
              <span>5. RESERVATION</span> <span class="text-xs font-mono font-normal text-slate-500">4 Attributes + 2 FKs</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-slate-900 underline">reservation_id (PK)</span> <span class="text-slate-500">SERIAL / INT</span></li>
              <li class="flex justify-between font-mono"><span>reserved_at</span> <span class="text-slate-500">TIMESTAMP DEFAULT NOW()</span></li>
              <li class="flex justify-between font-mono"><span>expires_at</span> <span class="text-slate-500">TIMESTAMP (NOW + 5 mins)</span></li>
              <li class="flex justify-between font-mono"><span>status</span> <span class="text-slate-500">PENDING / CONVERTED / EXPIRED</span></li>
            </ul>
          </div>

          <!-- RESERVATION_SEATS -->
          <div class="border border-slate-200 rounded-lg p-4 bg-purple-50 border-purple-200">
            <h3 class="text-sm font-bold text-purple-900 flex items-center justify-between">
              <span>6. RESERVATION_SEATS (Bridge Entity)</span> <span class="text-xs font-mono font-normal text-purple-700">Composite PK</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-purple-900 underline">reservation_id (PK, FK)</span> <span class="text-slate-500">INT (CASCADE)</span></li>
              <li class="flex justify-between font-mono"><span class="font-bold text-purple-900 underline">event_seat_id (PK, FK)</span> <span class="text-slate-500">INT (RESTRICT)</span></li>
            </ul>
            <p class="text-[11px] text-purple-800 mt-2 font-medium">Composite Key: (reservation_id, event_seat_id)</p>
          </div>

          <!-- BOOKING -->
          <div class="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 class="text-sm font-bold text-sky-800 flex items-center justify-between">
              <span>7. BOOKING</span> <span class="text-xs font-mono font-normal text-slate-500">4 Attributes</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-slate-900 underline">booking_id (PK)</span> <span class="text-slate-500">SERIAL / INT</span></li>
              <li class="flex justify-between font-mono"><span>booking_date</span> <span class="text-slate-500">TIMESTAMP DEFAULT NOW()</span></li>
              <li class="flex justify-between font-mono"><span>total_amount</span> <span class="text-slate-500">DECIMAL(10,2) CHECK (>=0)</span></li>
              <li class="flex justify-between font-mono"><span>status</span> <span class="text-slate-500">CONFIRMED / CANCELLED / REFUNDED</span></li>
            </ul>
          </div>

          <!-- BOOKING_SEATS -->
          <div class="border border-slate-200 rounded-lg p-4 bg-purple-50 border-purple-200">
            <h3 class="text-sm font-bold text-purple-900 flex items-center justify-between">
              <span>8. BOOKING_SEATS (Bridge Entity)</span> <span class="text-xs font-mono font-normal text-purple-700">Composite PK + Price</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-purple-900 underline">booking_id (PK, FK)</span> <span class="text-slate-500">INT (CASCADE)</span></li>
              <li class="flex justify-between font-mono"><span class="font-bold text-purple-900 underline">event_seat_id (PK, FK)</span> <span class="text-slate-500">INT (RESTRICT)</span></li>
              <li class="flex justify-between font-mono"><span>price</span> <span class="text-slate-500">DECIMAL(10,2) (Historical Price)</span></li>
            </ul>
            <p class="text-[11px] text-purple-800 mt-2 font-medium">Composite Key: (booking_id, event_seat_id)</p>
          </div>

          <!-- PAYMENT -->
          <div class="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 class="text-sm font-bold text-sky-800 flex items-center justify-between">
              <span>9. PAYMENT</span> <span class="text-xs font-mono font-normal text-slate-500">5 Attributes</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-slate-900 underline">payment_id (PK)</span> <span class="text-slate-500">SERIAL / INT</span></li>
              <li class="flex justify-between font-mono"><span>amount</span> <span class="text-slate-500">DECIMAL(10,2) NOT NULL</span></li>
              <li class="flex justify-between font-mono"><span>payment_method</span> <span class="text-slate-500">UPI / CARD / NET_BANKING</span></li>
              <li class="flex justify-between font-mono"><span>payment_status</span> <span class="text-slate-500">SUCCESS / FAILED / PENDING</span></li>
              <li class="flex justify-between font-mono"><span>transaction_date</span> <span class="text-slate-500">TIMESTAMP DEFAULT NOW()</span></li>
            </ul>
          </div>

          <!-- TICKET -->
          <div class="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h3 class="text-sm font-bold text-sky-800 flex items-center justify-between">
              <span>10. TICKET</span> <span class="text-xs font-mono font-normal text-slate-500">4 Attributes</span>
            </h3>
            <ul class="mt-3 space-y-1.5 text-xs">
              <li class="flex justify-between font-mono"><span class="font-bold text-slate-900 underline">ticket_id (PK)</span> <span class="text-slate-500">SERIAL / INT</span></li>
              <li class="flex justify-between font-mono"><span>qr_code</span> <span class="text-slate-500">VARCHAR(255) UNIQUE</span></li>
              <li class="flex justify-between font-mono"><span>issue_date</span> <span class="text-slate-500">TIMESTAMP DEFAULT NOW()</span></li>
              <li class="flex justify-between font-mono"><span>ticket_status</span> <span class="text-slate-500">ACTIVE / USED / CANCELLED</span></li>
            </ul>
          </div>

        </div>
      </div>
    </section>

    <!-- TAB 5: RELATIONAL SCHEMA (3NF) -->
    <section id="tab-schema" class="tab-content hidden space-y-6">
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 class="text-lg font-bold text-slate-900 mb-2">3NF Normalized Relational Schema</h2>
        <p class="text-xs text-slate-500 mb-6">Standard academic notation: <u>Underlined</u> = Primary Key, <em>Dashed/FK</em> = Foreign Key.</p>

        <div class="space-y-4 font-mono text-xs bg-slate-900 text-slate-100 p-6 rounded-xl overflow-x-auto leading-loose shadow-inner">
          <p class="text-slate-400">// 1. VENUE</p>
          <p><span class="text-sky-400 font-bold">VENUE</span> ( <span class="underline text-amber-300 font-bold">venue_id</span>, venue_name, address, city, capacity )</p>

          <p class="text-slate-400 pt-2">// 2. EVENT</p>
          <p><span class="text-sky-400 font-bold">EVENT</span> ( <span class="underline text-amber-300 font-bold">event_id</span>, <span class="text-emerald-400">venue_id*</span>, title, description, event_date, start_time, end_time, event_type, status )<br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: venue_id REFERENCES VENUE(venue_id)</span></p>

          <p class="text-slate-400 pt-2">// 3. EVENT_SEAT</p>
          <p><span class="text-sky-400 font-bold">EVENT_SEAT</span> ( <span class="underline text-amber-300 font-bold">event_seat_id</span>, <span class="text-emerald-400">event_id*</span>, seat_number, seat_type, price, status )<br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: event_id REFERENCES EVENT(event_id)</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; UNIQUE: (event_id, seat_number)</span></p>

          <p class="text-slate-400 pt-2">// 4. USER</p>
          <p><span class="text-sky-400 font-bold">USER</span> ( <span class="underline text-amber-300 font-bold">user_id</span>, name, email, password, phone, created_at )<br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; UNIQUE: email</span></p>

          <p class="text-slate-400 pt-2">// 5. RESERVATION (Resolves User context; NO direct User-Booking link)</p>
          <p><span class="text-sky-400 font-bold">RESERVATION</span> ( <span class="underline text-amber-300 font-bold">reservation_id</span>, <span class="text-emerald-400">user_id*</span>, <span class="text-emerald-400">event_id*</span>, reserved_at, expires_at, status )<br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: user_id REFERENCES USER(user_id)</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: event_id REFERENCES EVENT(event_id)</span></p>

          <p class="text-slate-400 pt-2">// 6. RESERVATION_SEATS (Bridge Entity for M:N between RESERVATION and EVENT_SEAT)</p>
          <p><span class="text-sky-400 font-bold">RESERVATION_SEATS</span> ( <span class="underline text-amber-300 font-bold">reservation_id*</span>, <span class="underline text-amber-300 font-bold">event_seat_id*</span> )<br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; Composite PK: (reservation_id, event_seat_id)</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: reservation_id REFERENCES RESERVATION(reservation_id)</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: event_seat_id REFERENCES EVENT_SEAT(event_seat_id)</span></p>

          <p class="text-slate-400 pt-2">// 7. BOOKING (1:0..1 mapping to RESERVATION; user context inherited)</p>
          <p><span class="text-sky-400 font-bold">BOOKING</span> ( <span class="underline text-amber-300 font-bold">booking_id</span>, <span class="text-emerald-400">reservation_id* [UNIQUE]</span>, booking_date, total_amount, status )<br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: reservation_id REFERENCES RESERVATION(reservation_id)</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; UNIQUE(reservation_id) enforces 1:0..1 cardinality</span></p>

          <p class="text-slate-400 pt-2">// 8. BOOKING_SEATS (Bridge Entity with Historical Snapshot Price)</p>
          <p><span class="text-sky-400 font-bold">BOOKING_SEATS</span> ( <span class="underline text-amber-300 font-bold">booking_id*</span>, <span class="underline text-amber-300 font-bold">event_seat_id*</span>, price )<br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; Composite PK: (booking_id, event_seat_id)</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: booking_id REFERENCES BOOKING(booking_id)</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: event_seat_id REFERENCES EVENT_SEAT(event_seat_id)</span></p>

          <p class="text-slate-400 pt-2">// 9. PAYMENT (1:M for Multi-Attempt Resilience)</p>
          <p><span class="text-sky-400 font-bold">PAYMENT</span> ( <span class="underline text-amber-300 font-bold">payment_id</span>, <span class="text-emerald-400">booking_id*</span>, amount, payment_method, payment_status, transaction_date )<br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: booking_id REFERENCES BOOKING(booking_id)</span></p>

          <p class="text-slate-400 pt-2">// 10. TICKET (1 Ticket : 1 Booked Seat)</p>
          <p><span class="text-sky-400 font-bold">TICKET</span> ( <span class="underline text-amber-300 font-bold">ticket_id</span>, <span class="text-emerald-400">booking_id*</span>, <span class="text-emerald-400">event_seat_id*</span>, qr_code, issue_date, ticket_status )<br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: booking_id REFERENCES BOOKING(booking_id)</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; FK: event_seat_id REFERENCES EVENT_SEAT(event_seat_id)</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; UNIQUE(booking_id, event_seat_id) enforces 1:1 seat-to-ticket correspondence</span><br>
          <span class="text-slate-400">&nbsp;&nbsp;&bull; UNIQUE: qr_code</span></p>
        </div>
      </div>
    </section>

    <!-- TAB 6: BOOKING WORKFLOW & STATE MACHINE -->
    <section id="tab-workflow" class="tab-content hidden space-y-6">
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 class="text-lg font-bold text-slate-900 mb-2">Ticket Booking Lifecycle &amp; State Transitions</h2>
        <p class="text-xs text-slate-500 mb-6">Step-by-step user journey, entity state synchronizations, and 5-minute timeout concurrency control.</p>

        <!-- Journey Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span class="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold mb-2">1</span>
            <h3 class="text-sm font-bold text-slate-900">User Login</h3>
            <p class="text-xs text-slate-500 mt-1">User authenticates. Creates session context.</p>
            <div class="mt-2 text-[11px] font-mono text-sky-700 bg-sky-50 px-2 py-1 rounded">USER(user_id)</div>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span class="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold mb-2">2</span>
            <h3 class="text-sm font-bold text-slate-900">Browse &amp; Select Event</h3>
            <p class="text-xs text-slate-500 mt-1">Filter concerts, movies, or college events by venue and date.</p>
            <div class="mt-2 text-[11px] font-mono text-sky-700 bg-sky-50 px-2 py-1 rounded">EVENT + VENUE</div>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span class="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold mb-2">3</span>
            <h3 class="text-sm font-bold text-slate-900">Seat Selection</h3>
            <p class="text-xs text-slate-500 mt-1">Interactive seating chart. Checks <code>status = 'AVAILABLE'</code>.</p>
            <div class="mt-2 text-[11px] font-mono text-sky-700 bg-sky-50 px-2 py-1 rounded">EVENT_SEAT</div>
          </div>

          <div class="p-4 rounded-xl bg-amber-50 border border-amber-200">
            <span class="w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs font-bold mb-2">4</span>
            <h3 class="text-sm font-bold text-amber-900">Temporary 5-Min Hold</h3>
            <p class="text-xs text-amber-800 mt-1">Locks seats in <code>RESERVATION_SEATS</code>. Countdown starts.</p>
            <div class="mt-2 text-[11px] font-mono text-amber-900 bg-white px-2 py-1 rounded border border-amber-300">expires_at = NOW + 5m</div>
          </div>

          <div class="p-4 rounded-xl bg-purple-50 border border-purple-200">
            <span class="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-bold mb-2">5</span>
            <h3 class="text-sm font-bold text-purple-900">Payment Gateway</h3>
            <p class="text-xs text-purple-800 mt-1">UPI/Card checkout. Retries allowed on failure without losing hold.</p>
            <div class="mt-2 text-[11px] font-mono text-purple-900 bg-white px-2 py-1 rounded border border-purple-300">PAYMENT(booking_id, status)</div>
          </div>

          <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <span class="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold mb-2">6</span>
            <h3 class="text-sm font-bold text-emerald-900">Confirmed Booking</h3>
            <p class="text-xs text-emerald-800 mt-1">Reservation converts (1:0..1). Seats transition to <code>BOOKED</code>.</p>
            <div class="mt-2 text-[11px] font-mono text-emerald-900 bg-white px-2 py-1 rounded border border-emerald-300">BOOKING + BOOKING_SEATS</div>
          </div>

          <div class="p-4 rounded-xl bg-sky-50 border border-sky-200">
            <span class="w-6 h-6 rounded-full bg-sky-600 text-white flex items-center justify-center text-xs font-bold mb-2">7</span>
            <h3 class="text-sm font-bold text-sky-900">E-Ticket Generation</h3>
            <p class="text-xs text-sky-800 mt-1">1 Unique Ticket generated for each seat with QR code.</p>
            <div class="mt-2 text-[11px] font-mono text-sky-900 bg-white px-2 py-1 rounded border border-sky-300">TICKET(qr_code) [1:1 Seat]</div>
          </div>

          <div class="p-4 rounded-xl bg-rose-50 border border-rose-200">
            <span class="w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-bold mb-2">&times;</span>
            <h3 class="text-sm font-bold text-rose-900">Expiration Branch</h3>
            <p class="text-xs text-rose-800 mt-1">If timer > 5 mins without success: Reservation <code>EXPIRED</code>, seats reset to <code>AVAILABLE</code>.</p>
            <div class="mt-2 text-[11px] font-mono text-rose-900 bg-white px-2 py-1 rounded border border-rose-300">0 Bookings Generated</div>
          </div>
        </div>

        <!-- Seat State Machine Table -->
        <h3 class="text-sm font-bold text-slate-900 mb-3">Seat State Machine &amp; Invariants</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th class="p-3">State</th>
                <th class="p-3">Trigger Event</th>
                <th class="p-3">Concurrent Behavior</th>
                <th class="p-3">Next Allowed Transitions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              <tr>
                <td class="p-3 font-mono font-bold text-emerald-700">AVAILABLE</td>
                <td class="p-3">Initial setup or expiration of temporary hold</td>
                <td class="p-3">Selectable by any browsing user</td>
                <td class="p-3 font-mono text-slate-700">&rarr; RESERVED, &rarr; BLOCKED</td>
              </tr>
              <tr>
                <td class="p-3 font-mono font-bold text-amber-700">RESERVED</td>
                <td class="p-3">User selects seats &amp; initiates checkout (5-min lock)</td>
                <td class="p-3">Locked out from other users</td>
                <td class="p-3 font-mono text-slate-700">&rarr; BOOKED (on success), &rarr; AVAILABLE (on timeout)</td>
              </tr>
              <tr>
                <td class="p-3 font-mono font-bold text-purple-700">BOOKED</td>
                <td class="p-3">Payment confirmed &amp; booking finalized</td>
                <td class="p-3">Permanently non-selectable</td>
                <td class="p-3 font-mono text-slate-700">&rarr; CANCELLED / REFUNDED (Admin only)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- TAB 7: COLLEGE VIVA DEFENSE GUIDE -->
    <section id="tab-viva" class="tab-content hidden space-y-6">
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 class="text-lg font-bold text-slate-900 mb-2">College DBMS Viva &amp; Project Defense Guide</h2>
        <p class="text-xs text-slate-500 mb-6">Expert technical answers to examiners' most challenging questions.</p>

        <div class="space-y-4">

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px]">Q1</span>
              Why is there NO direct relationship between USER and BOOKING?
            </h3>
            <p class="text-xs text-slate-700 mt-2 leading-relaxed">
              <strong>Answer:</strong> In enterprise ticketing architectures (like BookMyShow, Ticketmaster), booking is not an instantaneous atomic action from user click to confirmation. Seats must be temporarily locked while payment is processed. If we create a direct <code>USER &rarr; BOOKING</code> link, we violate normalization by creating redundant transitive dependencies (<code>USER &rarr; RESERVATION &rarr; BOOKING</code> and <code>USER &rarr; BOOKING</code>). By routing identity strictly through <code>RESERVATION</code>, we ensure that every booking is legally tied to a validated 5-minute hold lock, preventing ghost or unreserved bookings.
            </p>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px]">Q2</span>
              Why is the cardinality between RESERVATION and BOOKING written as 1 : 0..1?
            </h3>
            <p class="text-xs text-slate-700 mt-2 leading-relaxed">
              <strong>Answer:</strong> A reservation is a temporary holding structure. If the user completes payment within the 5-minute deadline, exactly <strong>1</strong> booking record is created. However, if the user abandons the checkout or payment fails and the 5 minutes expire, the reservation transitions to <code>EXPIRED</code>, yielding <strong>0</strong> bookings. Hence, the relationship is optional on the booking side (<code>0..1</code>), and <code>reservation_id</code> in the <code>BOOKING</code> table is marked <code>UNIQUE NOT NULL</code>.
            </p>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px]">Q3</span>
              Why do RESERVATION_SEATS and BOOKING_SEATS exist as separate bridge entities?
            </h3>
            <p class="text-xs text-slate-700 mt-2 leading-relaxed">
              <strong>Answer:</strong> Both resolve Many-to-Many (M:N) relationships: a reservation/booking contains multiple seats, and over time an event seat can be part of multiple temporary reservations (if prior ones expire). Furthermore, <code>BOOKING_SEATS</code> stores a snapshot attribute <code>price</code> representing the historical price paid at booking time, protecting financial records against future dynamic pricing adjustments in <code>EVENT_SEAT</code>.
            </p>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px]">Q4</span>
              How does the schema handle race conditions when two users click the same seat simultaneously?
            </h3>
            <p class="text-xs text-slate-700 mt-2 leading-relaxed">
              <strong>Answer:</strong> At the SQL transaction layer, concurrency is controlled using <strong>Pessimistic Row Locking</strong> (<code>SELECT ... FOR UPDATE</code>) on <code>EVENT_SEAT</code> within a serializable/repeatable read isolation level:
              <br><code class="block bg-slate-800 text-emerald-400 p-2 rounded mt-1.5 font-mono">SELECT * FROM EVENT_SEAT WHERE event_seat_id IN (101, 102) AND status = 'AVAILABLE' FOR UPDATE;</code>
              If another transaction already holds the lock, the second transaction is blocked or immediately fails with an error stating "Seat already held".
            </p>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px]">Q5</span>
              Why is BOOKING to PAYMENT modeled as 1 : M instead of 1 : 1?
            </h3>
            <p class="text-xs text-slate-700 mt-2 leading-relaxed">
              <strong>Answer:</strong> In real payment gateways (Razorpay, Stripe), transactions frequently fail due to insufficient funds, OTP timeouts, or network glitches. Modeling <code>1 : M</code> allows the system to log failed attempts with error messages, audit logs, and retry attempts under the same booking reference, before a final attempt achieves <code>payment_status = 'SUCCESS'</code>.
            </p>
          </div>

          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px]">Q6</span>
              How does the design ensure each E-Ticket corresponds to exactly one booked seat?
            </h3>
            <p class="text-xs text-slate-700 mt-2 leading-relaxed">
              <strong>Answer:</strong> In the <code>TICKET</code> table, we establish foreign keys to both <code>booking_id</code> and <code>event_seat_id</code>, enforced by a unique composite constraint <code>UNIQUE (booking_id, event_seat_id)</code>. This guarantees mathematically that a booking generates exactly 1 ticket per seat, each ticket receives a distinct cryptographic QR code, and duplicate tickets cannot be issued for the same seat.
            </p>
          </div>

        </div>
      </div>
    </section>

  </main>

  <!-- JAVASCRIPT FOR PAN, ZOOM, TABS, DOWNLOAD -->
  <script>
    let currentZoom = 1;
    let isPanning = false;
    let startX = 0, startY = 0;
    let scrollLeft = 0, scrollTop = 0;

    const wrapper = document.getElementById('svgWrapper');
    const container = document.getElementById('svgPanZoom');

    function zoomIn() {{
      currentZoom = Math.min(currentZoom + 0.15, 3.0);
      applyTransform();
    }}

    function zoomOut() {{
      currentZoom = Math.max(currentZoom - 0.15, 0.4);
      applyTransform();
    }}

    function resetZoom() {{
      currentZoom = 1.0;
      applyTransform();
      wrapper.scrollLeft = 0;
      wrapper.scrollTop = 0;
    }}

    function applyTransform() {{
      container.style.transform = `scale(${{currentZoom}})`;
    }}

    // Mouse drag pan
    wrapper.addEventListener('mousedown', (e) => {{
      isPanning = true;
      startX = e.pageX - wrapper.offsetLeft;
      startY = e.pageY - wrapper.offsetTop;
      scrollLeft = wrapper.scrollLeft;
      scrollTop = wrapper.scrollTop;
    }});

    wrapper.addEventListener('mouseleave', () => {{ isPanning = false; }});
    wrapper.addEventListener('mouseup', () => {{ isPanning = false; }});

    wrapper.addEventListener('mousemove', (e) => {{
      if(!isPanning) return;
      e.preventDefault();
      const x = e.pageX - wrapper.offsetLeft;
      const y = e.pageY - wrapper.offsetTop;
      const walkX = (x - startX) * 1.5;
      const walkY = (y - startY) * 1.5;
      wrapper.scrollLeft = scrollLeft - walkX;
      wrapper.scrollTop = scrollTop - walkY;
    }});

    // Tab Switching
    function switchTab(tabId) {{
      document.querySelectorAll('.tab-content').forEach(el => {{
        el.classList.add('hidden');
        el.classList.remove('block');
      }});
      document.querySelectorAll('.tab-btn').forEach(btn => {{
        btn.classList.remove('bg-sky-50', 'text-sky-700', 'font-bold', 'border', 'border-sky-200');
        btn.classList.add('hover:bg-slate-100', 'text-slate-700');
      }});

      const activeSection = document.getElementById(tabId);
      if(activeSection) {{
        activeSection.classList.remove('hidden');
        activeSection.classList.add('block');
      }}

      const btnId = tabId.replace('tab-', 'btn-');
      const activeBtn = document.getElementById(btnId);
      if(activeBtn) {{
        activeBtn.classList.add('bg-sky-50', 'text-sky-700', 'font-bold', 'border', 'border-sky-200');
        activeBtn.classList.remove('hover:bg-slate-100', 'text-slate-700');
      }}
    }}

    // Standalone SVG download
    function downloadSVG() {{
      const svgElement = container.querySelector('svg');
      if(!svgElement) return;
      const serializer = new XMLSerializer();
      const source = serializer.serializeToString(svgElement);
      const blob = new Blob([source], {{ type: 'image/svg+xml;charset=utf-8' }});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ticket_booking_chen_er_diagram.svg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }}
  </script>
</body>
</html>
"""

    # Save to local workspace
    with open("er_diagram.html", "w", encoding="utf-8") as f:
        f.write(html_template)
    print("Generated er_diagram.html in project folder.")

    # Save to Antigravity brain artifact folder
    artifact_dir = r"C:\Users\user\.gemini\antigravity\brain\6759ec78-93b0-49cd-b2a0-a3657d5f1130"
    if os.path.exists(artifact_dir):
        artifact_path = os.path.join(artifact_dir, "er_diagram_presentation.html")
        with open(artifact_path, "w", encoding="utf-8") as f:
            f.write(html_template)
        print(f"Generated artifact at {artifact_path}")

if __name__ == "__main__":
    build_presentation()
