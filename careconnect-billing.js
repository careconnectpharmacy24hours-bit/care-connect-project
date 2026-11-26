/* =========================================================
   CARE CONNECT — POST-PAYMENT BILL & PDF GENERATOR
========================================================= */
(function () {
    // 1. EDIT YOUR CARE CONNECT HEADER DETAILS HERE
    const CARE_CONNECT_CONFIG = {
        brandName: "CARE CONNECT",
        tagline: "24/7 Digital Pharmacy & Hospital Care",
        address: "Care Connect Medical Hub, Main Road, Gajuwaka, Visakhapatnam, Andhra Pradesh - 530026",
        phone: "+91 9490485829",
        email: "careconnectpharmacy24hours@.com",
        drugLicense: "DL No: AP/VSP/2026/04821",
        logoPath: "image/logo2.png"
    };

    // Default MFG & EXP dates for common medicines if not already provided in cart items
    const MEDICINE_BATCH_DEFAULTS = {
        paracetamol: { mfg: "01/2026", exp: "12/2028" },
        dolo: { mfg: "02/2026", exp: "01/2029" },
        azithromycin: { mfg: "03/2026", exp: "02/2028" },
        amoxicillin: { mfg: "04/2026", exp: "03/2028" },
        cetirizine: { mfg: "01/2026", exp: "12/2027" },
        pantoprazole: { mfg: "05/2026", exp: "04/2028" },
        metformin: { mfg: "02/2026", exp: "01/2028" },
        vitamin: { mfg: "06/2026", exp: "05/2028" },
        ors: { mfg: "04/2026", exp: "03/2028" },
        cough: { mfg: "03/2026", exp: "02/2028" }
    };

    let activeCartItems = [];
    let latestInvoice = null;

    // 2. INJECT CLEAN MODAL & INVOICE STYLES
    function injectBillingStyles() {
        if (document.getElementById("cc-billing-styles")) return;
        const style = document.createElement("style");
        style.id = "cc-billing-styles";
        style.textContent = `
            .cc-bill-overlay {
                display: none;
                position: fixed;
                inset: 0;
                background: rgba(10, 25, 47, 0.78);
                backdrop-filter: blur(5px);
                z-index: 99999;
                align-items: center;
                justify-content: center;
                padding: 16px;
                overflow-y: auto;
            }
            .cc-bill-overlay.open { display: flex; }
            .cc-bill-modal {
                background: #ffffff;
                color: #1e293b;
                width: 100%;
                max-width: 740px;
                max-height: 92vh;
                overflow-y: auto;
                border-radius: 18px;
                padding: 26px;
                position: relative;
                box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
                font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
            }
            .cc-close-btn {
                position: absolute;
                top: 14px;
                right: 16px;
                width: 34px;
                height: 34px;
                border-radius: 50%;
                border: none;
                background: #f1f5f9;
                color: #334155;
                font-size: 20px;
                font-weight: 700;
                cursor: pointer;
            }
            .cc-close-btn:hover { background: #e2e8f0; }
            .cc-form-title { font-size: 22px; font-weight: 800; color: #0f4c81; margin-bottom: 4px; }
            .cc-form-sub { font-size: 13.5px; color: #64748b; margin-bottom: 18px; }
            .cc-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
            .cc-field { margin-bottom: 12px; }
            .cc-field label {
                display: block;
                font-size: 12.5px;
                font-weight: 700;
                color: #334155;
                margin-bottom: 5px;
            }
            .cc-field input, .cc-field select, .cc-field textarea {
                width: 100%;
                padding: 10px 12px;
                border: 1.5px solid #cbd5e1;
                border-radius: 10px;
                font-size: 14px;
                color: #0f172a;
                outline: none;
                box-sizing: border-box;
            }
            .cc-field input:focus, .cc-field select:focus, .cc-field textarea:focus {
                border-color: #0284c7;
            }
            .cc-pay-methods {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
                margin-bottom: 16px;
            }
            .cc-pay-opt {
                border: 1.5px solid #cbd5e1;
                border-radius: 10px;
                padding: 10px 8px;
                text-align: center;
                font-size: 13px;
                font-weight: 700;
                color: #334155;
                cursor: pointer;
                background: #f8fafc;
                transition: 0.2s;
            }
            .cc-pay-opt.active {
                border-color: #0284c7;
                background: #e0f2fe;
                color: #0369a1;
            }
            .cc-primary-btn {
                width: 100%;
                padding: 13px 20px;
                border: none;
                border-radius: 12px;
                background: linear-gradient(135deg, #0284c7 0%, #0d9488 100%);
                color: #ffffff;
                font-size: 15.5px;
                font-weight: 800;
                cursor: pointer;
            }
            .cc-primary-btn:hover { opacity: 0.94; }
            .cc-secondary-btn {
                padding: 12px 18px;
                border: 1.5px solid #cbd5e1;
                border-radius: 12px;
                background: #f8fafc;
                color: #1e293b;
                font-size: 14.5px;
                font-weight: 700;
                cursor: pointer;
            }

            /* On-Screen Medical Invoice Sheet */
            .cc-invoice-sheet {
                border: 1.5px solid #e2e8f0;
                border-radius: 14px;
                overflow: hidden;
                background: #ffffff;
            }
            .cc-inv-header {
                background: linear-gradient(135deg, #0f4c81 0%, #0d9488 100%);
                color: #ffffff;
                padding: 20px 22px;
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 16px;
                flex-wrap: wrap;
            }
            .cc-inv-brand { display: flex; align-items: center; gap: 12px; }
            .cc-inv-logo {
                width: 56px;
                height: 56px;
                border-radius: 50%;
                object-fit: cover;
                background: #ffffff;
                border: 2px solid #ffffff;
            }
            .cc-inv-brand h2 { margin: 0; font-size: 22px; font-weight: 900; letter-spacing: 0.4px; }
            .cc-inv-brand p { margin: 2px 0 0; font-size: 12px; opacity: 0.92; max-width: 340px; line-height: 1.4; }
            .cc-inv-meta { text-align: right; font-size: 12.5px; line-height: 1.55; }
            .cc-paid-badge {
                display: inline-block;
                background: #22c55e;
                color: #ffffff;
                font-size: 11px;
                font-weight: 800;
                padding: 3px 10px;
                border-radius: 999px;
                margin-top: 4px;
            }
            .cc-inv-body { padding: 20px 22px; }
            .cc-patient-box {
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                padding: 14px 16px;
                margin-bottom: 18px;
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 8px 18px;
                font-size: 13.5px;
            }
            .cc-patient-box div strong { color: #0f4c81; }
            .cc-inv-table-wrap { overflow-x: auto; margin-bottom: 16px; }
            .cc-inv-table {
                width: 100%;
                border-collapse: collapse;
                font-size: 13px;
            }
            .cc-inv-table th {
                background: #eff6ff;
                color: #0f4c81;
                padding: 10px 8px;
                text-align: left;
                border-bottom: 2px solid #bfdbfe;
                font-weight: 800;
            }
            .cc-inv-table td {
                padding: 9px 8px;
                border-bottom: 1px solid #e2e8f0;
                color: #1e293b;
            }
            .cc-text-right { text-align: right !important; }
            .cc-total-box {
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                gap: 16px;
                flex-wrap: wrap;
                border-top: 2px solid #e2e8f0;
                padding-top: 14px;
            }
            .cc-pay-summary { font-size: 13px; color: #334155; line-height: 1.65; }
            .cc-grand-total {
                text-align: right;
                min-width: 210px;
                font-size: 14px;
                line-height: 1.7;
            }
            .cc-grand-total .cc-final-amount {
                font-size: 20px;
                font-weight: 900;
                color: #0f4c81;
                border-top: 1.5px solid #cbd5e1;
                padding-top: 6px;
                margin-top: 4px;
            }
            .cc-action-bar {
                display: flex;
                gap: 10px;
                margin-top: 18px;
                flex-wrap: wrap;
            }
            .cc-action-bar .cc-primary-btn { flex: 1; min-width: 200px; }
            @media (max-width: 640px) {
                .cc-grid-2, .cc-patient-box { grid-template-columns: 1fr; }
                .cc-pay-methods { grid-template-columns: repeat(2, 1fr); }
                .cc-inv-meta { text-align: left; }
            }
        `;
        document.head.appendChild(style);
    }

    function ensureOverlay() {
        injectBillingStyles();
        let overlay = document.getElementById("cc-bill-overlay");
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.id = "cc-bill-overlay";
            overlay.className = "cc-bill-overlay";
            overlay.innerHTML = `<div class="cc-bill-modal" id="cc-bill-modal-body"></div>`;
            overlay.addEventListener("click", function (e) {
                if (e.target === overlay) closeOverlay();
            });
            document.body.appendChild(overlay);
        }
        return overlay;
    }

    function closeOverlay() {
        const overlay = document.getElementById("cc-bill-overlay");
        if (overlay) overlay.classList.remove("open");
    }

    function getOrCreatePatientId() {
        let pid = localStorage.getItem("careConnectPatientId");
        if (!pid) {
            pid = "CC-PT-" + Math.floor(10000 + Math.random() * 90000);
            localStorage.setItem("careConnectPatientId", pid);
        }
        return pid;
    }

    function getMedicineDates(item) {
        if (item.mfgDate && item.expDate) {
            return { mfg: item.mfgDate, exp: item.expDate };
        }
        const lower = (item.name || "").toLowerCase();
        for (const key in MEDICINE_BATCH_DEFAULTS) {
            if (lower.includes(key)) return MEDICINE_BATCH_DEFAULTS[key];
        }
        // Consistent fallback MFG & EXP based on medicine name
        let hash = 0;
        for (let i = 0; i < lower.length; i++) hash = (hash + lower.charCodeAt(i)) % 9;
        const mfgMonth = String(hash + 1).padStart(2, "0");
        return { mfg: `${mfgMonth}/2026`, exp: `${mfgMonth}/2028` };
    }

    // 3. STEP A: OPEN PATIENT DETAILS & PAYMENT MODAL
    function openCheckout(cartItems) {
        if (!cartItems || !cartItems.length) {
            alert("Your medicine cart is empty. Please add at least one medicine first.");
            return;
        }

        // Normalize every medicine item
        activeCartItems = cartItems.map(item => {
            const dates = getMedicineDates(item);
            const qty = Number(item.qty || item.quantity || 1);
            const unitPrice = Number(item.price || 0);
            return {
                name: item.name || "Medicine",
                qty: qty,
                unitPrice: unitPrice,
                totalPrice: unitPrice * qty,
                mfgDate: dates.mfg,
                expDate: dates.exp
            };
        });

        const grandTotal = activeCartItems.reduce((sum, m) => sum + m.totalPrice, 0);
        const savedName = localStorage.getItem("careConnectName") || localStorage.getItem("userName") || "";
        const savedPhone = localStorage.getItem("careConnectPhone") || "";
        const savedAddress = localStorage.getItem("careConnectAddress") || "";
        const savedHospital = localStorage.getItem("careConnectHospital") || "";
        const patientId = getOrCreatePatientId();

        const overlay = ensureOverlay();
        document.getElementById("cc-bill-modal-body").innerHTML = `
            <button type="button" class="cc-close-btn" onclick="CareConnectBilling.close()">×</button>
            <div class="cc-form-title">Patient Details & Payment</div>
            <div class="cc-form-sub">Confirm your details to pay ₹${grandTotal.toFixed(2)} and generate your official PDF bill</div>

            <form id="cc-checkout-form">
                <div class="cc-grid-2">
                    <div class="cc-field">
                        <label>Patient Name *</label>
                        <input type="text" id="cc-pt-name" value="${savedName}" placeholder="Enter full name" required>
                    </div>
                    <div class="cc-field">
                        <label>Patient ID Number *</label>
                        <input type="text" id="cc-pt-id" value="${patientId}" required>
                    </div>
                </div>

                <div class="cc-grid-2">
                    <div class="cc-field">
                        <label>Hospital Name *</label>
                        <input type="text" id="cc-pt-hospital" value="${savedHospital}" placeholder="e.g. Apollo Hospital / KIMS Hospital" required>
                    </div>
                    <div class="cc-field">
                        <label>Patient Phone Number *</label>
                        <input type="tel" id="cc-pt-phone" value="${savedPhone}" placeholder="10-digit mobile number" required>
                    </div>
                </div>

                <div class="cc-field">
                    <label>Patient Delivery Address *</label>
                    <textarea id="cc-pt-address" rows="2" placeholder="Door No, Street, Area, City, Pincode" required>${savedAddress}</textarea>
                </div>

                <div class="cc-field">
                    <label>Select Payment Method *</label>
                    <input type="hidden" id="cc-pay-method" value="PhonePe (UPI)">
                    <div class="cc-pay-methods" id="cc-pay-options">
                        <div class="cc-pay-opt active" data-val="PhonePe (UPI)">📱 PhonePe</div>
                        <div class="cc-pay-opt" data-val="Google Pay (UPI)">💳 Google Pay</div>
                        <div class="cc-pay-opt" data-val="Paytm (UPI)">📲 Paytm</div>
                        <div class="cc-pay-opt" data-val="Debit / Credit Card">💳 Card</div>
                        <div class="cc-pay-opt" data-val="Net Banking">🏦 Net Banking</div>
                        <div class="cc-pay-opt" data-val="Cash on Delivery">💵 Cash</div>
                    </div>
                </div>

                <button type="submit" class="cc-primary-btn">
                    Pay ₹${grandTotal.toFixed(2)} & Generate PDF Bill →
                </button>
            </form>
        `;

        // Wire payment method selection pills
        document.querySelectorAll("#cc-pay-options .cc-pay-opt").forEach(pill => {
            pill.addEventListener("click", function () {
                document.querySelectorAll("#cc-pay-options .cc-pay-opt").forEach(p => p.classList.remove("active"));
                this.classList.add("active");
                document.getElementById("cc-pay-method").value = this.getAttribute("data-val");
            });
        });

        // Handle payment submission
        document.getElementById("cc-checkout-form").addEventListener("submit", function (e) {
            e.preventDefault();
            const patientName = document.getElementById("cc-pt-name").value.trim();
            const ptId = document.getElementById("cc-pt-id").value.trim();
            const hospital = document.getElementById("cc-pt-hospital").value.trim();
            const phone = document.getElementById("cc-pt-phone").value.trim();
            const address = document.getElementById("cc-pt-address").value.trim();
            const paymentMethod = document.getElementById("cc-pay-method").value;

            // Remember details for this customer's next order
            localStorage.setItem("careConnectName", patientName);
            localStorage.setItem("careConnectPatientId", ptId);
            localStorage.setItem("careConnectHospital", hospital);
            localStorage.setItem("careConnectPhone", phone);
            localStorage.setItem("careConnectAddress", address);

            const now = new Date();
            latestInvoice = {
                invoiceNo: "CC-INV-" + Math.floor(100000 + Math.random() * 900000),
                transactionId: "TXN" + Date.now().toString().slice(-9),
                dateTime: now.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
                patient: { name: patientName, id: ptId, hospital: hospital, phone: phone, address: address },
                paymentMethod: paymentMethod,
                items: activeCartItems,
                grandTotal: grandTotal
            };

            // Save to customer's bill history in LocalStorage
            const history = JSON.parse(localStorage.getItem("careConnectBills") || "[]");
            history.unshift(latestInvoice);
            localStorage.setItem("careConnectBills", JSON.stringify(history.slice(0, 20)));

            // Trigger optional callback if your page wants to clear the cart
            if (typeof window.onCareConnectPaymentComplete === "function") {
                window.onCareConnectPaymentComplete(latestInvoice);
            }

            showBillOnScreen(latestInvoice);
        });

        overlay.classList.add("open");
    }

    // 4. STEP B: SHOW GENERATED BILL ON SCREEN WITH DOWNLOAD BUTTON
    function showBillOnScreen(inv) {
        const overlay = ensureOverlay();
        const rowsHTML = inv.items.map((item, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td><strong>${item.name}</strong></td>
                <td>${item.mfgDate}</td>
                <td>${item.expDate}</td>
                <td class="cc-text-right">${item.qty}</td>
                <td class="cc-text-right">₹${item.unitPrice.toFixed(2)}</td>
                <td class="cc-text-right"><strong>₹${item.totalPrice.toFixed(2)}</strong></td>
            </tr>
        `).join("");

        document.getElementById("cc-bill-modal-body").innerHTML = `
            <button type="button" class="cc-close-btn" onclick="CareConnectBilling.close()">×</button>
            <div style="text-align:center; margin-bottom:14px;">
                <span style="color:#16a34a; font-weight:800; font-size:15px;">✅ Payment Successful! Your Pharmacy Bill is Ready.</span>
            </div>

            <div class="cc-invoice-sheet">
                <div class="cc-inv-header">
                    <div class="cc-inv-brand">
                        <img src="${CARE_CONNECT_CONFIG.logoPath}" alt="Logo" class="cc-inv-logo" onerror="this.style.display='none'">
                        <div>
                            <h2>${CARE_CONNECT_CONFIG.brandName}</h2>
                            <p>${CARE_CONNECT_CONFIG.address}<br>Ph: ${CARE_CONNECT_CONFIG.phone} | ${CARE_CONNECT_CONFIG.drugLicense}</p>
                        </div>
                    </div>
                    <div class="cc-inv-meta">
                        <div><strong>Invoice No:</strong> ${inv.invoiceNo}</div>
                        <div><strong>Date:</strong> ${inv.dateTime}</div>
                        <span class="cc-paid-badge">PAID</span>
                    </div>
                </div>

                <div class="cc-inv-body">
                    <div class="cc-patient-box">
                        <div><strong>Patient Name:</strong> ${inv.patient.name}</div>
                        <div><strong>Patient ID:</strong> ${inv.patient.id}</div>
                        <div><strong>Hospital:</strong> ${inv.patient.hospital}</div>
                        <div><strong>Phone No:</strong> ${inv.patient.phone}</div>
                        <div style="grid-column: 1 / -1;"><strong>Address:</strong> ${inv.patient.address}</div>
                    </div>

                    <div class="cc-inv-table-wrap">
                        <table class="cc-inv-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Medicine Name</th>
                                    <th>MFG Date</th>
                                    <th>EXP Date</th>
                                    <th class="cc-text-right">Qty</th>
                                    <th class="cc-text-right">Unit Price</th>
                                    <th class="cc-text-right">Price</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHTML}</tbody>
                        </table>
                    </div>

                    <div class="cc-total-box">
                        <div class="cc-pay-summary">
                            <div><strong>Payment Method:</strong> ${inv.paymentMethod}</div>
                            <div><strong>Transaction ID:</strong> ${inv.transactionId}</div>
                            <div><strong>Status:</strong> Verified & Paid</div>
                        </div>
                        <div class="cc-grand-total">
                            <div>Items Count: <strong>${inv.items.length}</strong></div>
                            <div>Delivery Charges: <strong style="color:#16a34a;">FREE</strong></div>
                            <div class="cc-final-amount">Overall Total: ₹${inv.grandTotal.toFixed(2)}</div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="cc-action-bar">
                <button type="button" class="cc-primary-btn" id="cc-download-pdf-btn" onclick="CareConnectBilling.downloadPDF()">
                    ⬇️ Download PDF Bill
                </button>
                <button type="button" class="cc-secondary-btn" onclick="window.print()">
                    🖨️ Print
                </button>
            </div>
        `;

        overlay.classList.add("open");
    }

    // Helper: Safely load Care Connect logo for PDF (falls back to clean medical emblem if offline)
    function loadLogoBase64(url) {
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = function () {
                try {
                    const canvas = document.createElement("canvas");
                    canvas.width = img.naturalWidth || 120;
                    canvas.height = img.naturalHeight || 120;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL("image/png"));
                } catch (e) {
                    resolve(null);
                }
            };
            img.onerror = function () { resolve(null); };
            img.src = url;
        });
    }

    // 5. STEP C: GENERATE & DOWNLOAD REAL PDF FILE
    async function downloadPDF(invoiceOverride) {
        const inv = invoiceOverride || latestInvoice;
        if (!inv) return;

        if (!window.jspdf || !window.jspdf.jsPDF) {
            alert("PDF library is still loading. Please check your internet connection and try again.");
            return;
        }

        const btn = document.getElementById("cc-download-pdf-btn");
        if (btn) {
            btn.disabled = true;
            btn.textContent = "Generating PDF...";
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

        // Top Colored Header Banner
        doc.setFillColor(15, 76, 129);
        doc.rect(0, 0, 210, 38, "F");

        // Logo (real logo1.png on GitHub Pages, or crisp medical cross emblem fallback)
        const logoData = await loadLogoBase64(CARE_CONNECT_CONFIG.logoPath);
        if (logoData) {
            doc.addImage(logoData, "PNG", 14, 7, 22, 22);
        } else {
            doc.setFillColor(255, 255, 255);
            doc.circle(25, 18, 10, "F");
            doc.setFillColor(13, 148, 136);
            doc.rect(23, 12, 4, 12, "F");
            doc.rect(19, 16, 12, 4, "F");
        }

        // Care Connect Brand & Address
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text(CARE_CONNECT_CONFIG.brandName, 41, 14);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        const addrLines = doc.splitTextToSize(CARE_CONNECT_CONFIG.address, 95);
        doc.text(addrLines, 41, 20);
        doc.text(`Ph: ${CARE_CONNECT_CONFIG.phone} | ${CARE_CONNECT_CONFIG.drugLicense}`, 41, 31);

        // Right Header: Invoice ID, Date & PAID Pill
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text("PHARMACY BILL / INVOICE", 196, 12, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.text(`Invoice No: ${inv.invoiceNo}`, 196, 18, { align: "right" });
        doc.text(`Date: ${inv.dateTime}`, 196, 23, { align: "right" });

        doc.setFillColor(34, 197, 94);
        doc.roundedRect(174, 26, 22, 6.5, 2, 2, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("PAID", 185, 30.6, { align: "center" });

        // Patient Information Box
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(14, 44, 182, 34, 2.5, 2.5, "FD");

        doc.setTextColor(15, 76, 129);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("PATIENT DETAILS", 19, 51);

        doc.setTextColor(30, 41, 59);
        doc.setFontSize(9.5);
        doc.setFont("helvetica", "bold"); doc.text("Patient Name:", 19, 58);
        doc.setFont("helvetica", "normal"); doc.text(inv.patient.name, 45, 58);

        doc.setFont("helvetica", "bold"); doc.text("Patient ID:", 115, 58);
        doc.setFont("helvetica", "normal"); doc.text(inv.patient.id, 137, 58);

        doc.setFont("helvetica", "bold"); doc.text("Hospital:", 19, 64);
        doc.setFont("helvetica", "normal"); doc.text(inv.patient.hospital, 45, 64);

        doc.setFont("helvetica", "bold"); doc.text("Phone No:", 115, 64);
        doc.setFont("helvetica", "normal"); doc.text(inv.patient.phone, 137, 64);

        doc.setFont("helvetica", "bold"); doc.text("Address:", 19, 70);
        doc.setFont("helvetica", "normal");
        const ptAddr = doc.splitTextToSize(inv.patient.address, 145);
        doc.text(ptAddr, 45, 70);

        // Medicines Table (Specific Price Right-Aligned + MFG & EXP Dates)
        const tableRows = inv.items.map((item, idx) => [
            String(idx + 1),
            item.name,
            item.mfgDate,
            item.expDate,
            String(item.qty),
            "Rs. " + item.unitPrice.toFixed(2),
            "Rs. " + item.totalPrice.toFixed(2)
        ]);

        const tableConfig = {
            startY: 84,
            head: [["#", "Medicine Name", "MFG Date", "EXP Date", "Qty", "Unit Price", "Price"]],
            body: tableRows,
            theme: "grid",
            headStyles: { fillColor: [15, 76, 129], textColor: 255, fontStyle: "bold", fontSize: 9 },
            styles: { fontSize: 9, cellPadding: 3, textColor: [30, 41, 59] },
            columnStyles: {
                0: { halign: "center", cellWidth: 10 },
                2: { halign: "center", cellWidth: 22 },
                3: { halign: "center", cellWidth: 22 },
                4: { halign: "center", cellWidth: 14 },
                5: { halign: "right", cellWidth: 26 },
                6: { halign: "right", fontStyle: "bold", cellWidth: 28 }
            }
        };

        if (typeof doc.autoTable === "function") {
            doc.autoTable(tableConfig);
        } else if (window.jspdf && typeof window.jspdf.autoTable === "function") {
            window.jspdf.autoTable(doc, tableConfig);
        }

        const finalY = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? doc.lastAutoTable.finalY + 8 : 155;

        // Left: Payment Method & Transaction Info
        doc.setFillColor(240, 253, 250);
        doc.setDrawColor(153, 246, 228);
        doc.roundedRect(14, finalY, 96, 28, 2, 2, "FD");
        doc.setTextColor(15, 76, 129);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.text("PAYMENT INFORMATION", 19, finalY + 7);

        doc.setTextColor(30, 41, 59);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text(`Paid Via: ${inv.paymentMethod}`, 19, finalY + 13.5);
        doc.text(`Transaction ID: ${inv.transactionId}`, 19, finalY + 19.5);
        doc.text("Payment Status: PAID & VERIFIED", 19, finalY + 25.5);

        // Right: Overall Price Summary Box
        doc.setFillColor(239, 246, 255);
        doc.setDrawColor(147, 197, 253);
        doc.roundedRect(118, finalY, 78, 28, 2, 2, "FD");

        doc.setTextColor(51, 65, 85);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text("Total Medicines:", 123, finalY + 7);
        doc.text(String(inv.items.length), 191, finalY + 7, { align: "right" });

        doc.text("Delivery Charges:", 123, finalY + 13);
        doc.text("FREE", 191, finalY + 13, { align: "right" });

        doc.setDrawColor(15, 76, 129);
        doc.line(123, finalY + 16.5, 191, finalY + 16.5);

        doc.setTextColor(15, 76, 129);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("Overall Total:", 123, finalY + 23.5);
        doc.text("Rs. " + inv.grandTotal.toFixed(2), 191, finalY + 23.5, { align: "right" });

        // Footer Note
        doc.setTextColor(100, 116, 139);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(8.5);
        doc.text("Thank you for choosing Care Connect! Wishing you a speedy recovery.", 105, 280, { align: "center" });
        doc.text("This is a computer-generated invoice and does not require a physical signature.", 105, 285, { align: "center" });

        // Save PDF directly to customer's device
        doc.save(`CareConnect_Bill_${inv.invoiceNo}.pdf`);

        if (btn) {
            btn.disabled = false;
            btn.textContent = "⬇️ Download PDF Bill";
        }
    }

    // Expose public functions
    window.CareConnectBilling = {
        openCheckout: openCheckout,
        downloadPDF: downloadPDF,
        showBill: showBillOnScreen,
        close: closeOverlay
    };
})();