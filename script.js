let currentFile = null;
let currentRotation = 0;
let currentScale = 1;
let pdfScale = 1; // default zoom
let pdfRotation = 0; // default rotation
let pdfPage = null; // store the loaded PDF page
let pdfDoc = null; // store the loaded PDF document
let pdfFile = null; // store the current PDF file
let panX = 0, panY = 0;
let isPanning = false;
let startX = 0, startY = 0;
let startPanX = 0, startPanY = 0;



function renderPdfPage() {
  if (!pdfPage) return;
  const viewport = pdfPage.getViewport({ scale: pdfScale, rotation: pdfRotation });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.height = viewport.height;
  canvas.width = viewport.width;
  canvas.style.background = "#fff";
  pdfPage.render({ canvasContext: context, viewport: viewport }).promise.then(function() {
    const previewArea = document.getElementById("imgPreviewArea");
    previewArea.innerHTML = "";
    previewArea.appendChild(canvas);
    canvas.ondragstart = () => false; // Prevent native drag

canvas.addEventListener('mousedown', function(e) {
  isPanning = true;
  startX = e.clientX;
  startY = e.clientY;
  startPanX = panX;
  startPanY = panY;
  canvas.style.cursor = 'grabbing';
});

document.addEventListener('mousemove', function(e) {
  if (!isPanning) return;
  panX = startPanX + (e.clientX - startX);
  panY = startPanY + (e.clientY - startY);
  applyPdfTransform();
});

document.addEventListener('mouseup', function() {
  isPanning = false;
  if (canvas) canvas.style.cursor = 'grab';
});

    document.getElementById("previewControls").style.display = "block";
  });
}

function applyTransform() {
  const img = document.getElementById("previewImg");
  if (img) {
    img.style.transform =
      `translate(calc(-50% + ${panX}px), calc(-50% + ${panY}px)) scale(${currentScale}) rotate(${currentRotation}deg)`;
  }
}



function showImagePreview(base64) {
  const preview = document.getElementById("imgPreviewArea");
  preview.innerHTML = `<img id="previewImg" src="${base64}" alt="Preview" />`;
  document.getElementById("previewControls").style.display = "block";
  currentRotation = 0;
  currentScale = 1;
  panX = 0;
  panY = 0;
  applyTransform();
}

function extractCurrencyValues(ocrText) {
  // Regex to match common currency symbols and amounts, e.g., $1,234.56 or ₹ 2,500.00
  const currencyRegex = /([₹$€£])\s?([\d,.]+(?:\.\d{1,2})?)/g;
  let matches = [];
  let match;
  while ((match = currencyRegex.exec(ocrText)) !== null) {
    matches.push({
      symbol: match[1],
      amount: parseFloat(match[2].replace(/,/g, ''))
    });
  }
  return matches; // Array of {symbol, amount}
}

async function getExchangeRate(symbol) {
  // Map symbol to currency code
  const symbolToCode = { '$': 'USD', '₹': 'INR', '€': 'EUR', '£': 'GBP' };
  const base = symbolToCode[symbol] || 'USD';
  if (base === 'USD') return 1; // No conversion needed

  // For demo: hardcode some rates, or use a real API for production
  const rates = { 'INR': 0.012, 'EUR': 1.07, 'GBP': 1.27 }; // Example rates
  return rates[base] || 1;
}

async function processAndDisplayCurrency(ocrText) {
  const values = extractCurrencyValues(ocrText);
  const outputDiv = document.getElementById('usdEquivalentField');
  if (values.length === 0) {
    outputDiv.innerText = "No currency value found.";
    return;
  }
  // Show the first detected value for simplicity
  const { symbol, amount } = values[0];
  const rate = await getExchangeRate(symbol);
  const usdEquivalent = amount * rate;
  outputDiv.innerText =
    `Detected: ${symbol}${amount.toLocaleString()} (USD: $${usdEquivalent.toFixed(2)})`;
}


function applyPdfTransform() {
  const canvas = document.querySelector('#imgPreviewArea canvas');
  if (canvas) {
    canvas.style.transform =
      `translate(calc(-50% + ${panX}px), calc(-50% + ${panY}px)) scale(${currentScale}) rotate(${currentRotation}deg)`;
  }
}

Dropzone.autoDiscover = false;
const dropzone = new Dropzone("#dropzone", {
  url: "#",
  autoProcessQueue: false,
  maxFiles: 1,
  acceptedFiles: "image/*,.pdf",
  dictDefaultMessage: "",
  init: function () {
this.on("addedfile", function (file) {
  if (this.files.length > 1) this.removeFile(this.files[0]);
  currentFile = file;
  document.getElementById("fileName").textContent = `Selected: ${file.name}`;
  if (file.type.startsWith("image/")) {
      panX = 0;
      panY = 0;
      currentScale = 1;
      currentRotation = 0;

    const reader = new FileReader();
reader.onload = function(e) {
document.getElementById("imgPreviewArea").innerHTML = `<img id="previewImg" src="${e.target.result}" alt="Preview" />`;
  const img = document.getElementById("previewImg");
  img.ondragstart = () => false; // Prevent default drag

  // Mouse panning handlers
  img.addEventListener('mousedown', function(e) {
    isPanning = true;
    startX = e.clientX;
    startY = e.clientY;
    startPanX = panX;
    startPanY = panY;
    img.style.cursor = 'grabbing';
  });

  document.addEventListener('mousemove', function(e) {
    if (!isPanning) return;
    panX = startPanX + (e.clientX - startX);
    panY = startPanY + (e.clientY - startY);
    applyTransform();
  });

  document.addEventListener('mouseup', function() {
    isPanning = false;
    if (img) img.style.cursor = 'grab';
  });

  document.getElementById("previewControls").style.display = "block";
  currentRotation = 0;
  currentScale = 1;
  panX = 0;
  panY = 0;
  applyTransform();
};
    reader.readAsDataURL(file);
  }else if (file.type === "application/pdf") {
      panX = 0;
  panY = 0;
  currentScale = 1;
  currentRotation = 0;

  const reader = new FileReader();
  reader.onload = function(e) {
    const typedarray = new Uint8Array(e.target.result);
    pdfjsLib.getDocument({ data: typedarray }).promise.then(function(pdf) {
      pdfDoc = pdf;
      pdfDoc.getPage(1).then(function(page) {
        pdfPage = page;
        pdfScale = 1;
        pdfRotation = 0;
        renderPdfPage();
      });
    });
  };
  reader.readAsArrayBuffer(file);
}
 else {
    document.getElementById("imgPreviewArea").innerHTML = `<div style="padding:20px;">Preview Not Supported</div>`;
    document.getElementById("previewControls").style.display = "none";
  }
});
    this.on("removedfile", function () {
      currentFile = null;
      pdfPage = null;
      pdfDoc = null;
      pdfScale = 1;
      pdfRotation = 0;

      document.getElementById("fileName").textContent = "";
      
    });
  }
});

document.getElementById("rotateLeftBtn").onclick = function() {
  if (pdfPage) {
    pdfRotation = (pdfRotation - 90) % 360;
    renderPdfPage();
  } else {
    currentRotation -= 90;
    applyTransform();
  }
};
document.getElementById("rotateRightBtn").onclick = function() {
  if (pdfPage) {
    pdfRotation = (pdfRotation + 90) % 360;
    renderPdfPage();
  } else {
    currentRotation += 90;
    applyTransform();
  }
};
document.getElementById("zoomInBtn").onclick = function() {
  if (pdfPage) {
    pdfScale = Math.min(pdfScale + 0.2, 3);
    renderPdfPage();
  } else {
    currentScale = Math.min(currentScale + 0.2, 3);
    applyTransform();
  }
};
document.getElementById("zoomOutBtn").onclick = function() {
  if (pdfPage) {
    pdfScale = Math.max(pdfScale - 0.2, 0.4);
    renderPdfPage();
  } else {
    currentScale = Math.max(currentScale - 0.2, 0.4);
    applyTransform();
  }
};

const CLIENT_ID = "599978429366-cm7os00pcoa2q5m0n2qi73110pq24ru9.apps.googleusercontent.com";
const SCOPES = "https://www.googleapis.com/auth/cloud-platform";

async function getAccessToken() {
  return new Promise((resolve, reject) => {
    const tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: (tokenResponse) => {
        if (tokenResponse?.access_token) resolve(tokenResponse.access_token);
        else reject("Failed to get access token");
      }
    });
    tokenClient.requestAccessToken();
  });
}
document.getElementById("toggleRawBtn").onclick = function() {
  const rawDiv = document.getElementById("rawOcrCollapse");
  if (rawDiv.style.display === "block") {
    rawDiv.style.display = "none";
    this.textContent = "Show Raw OCR ▼";
  } else {
    rawDiv.style.display = "block";
    this.textContent = "Hide Raw OCR ▲";
  }
};

document.getElementById("processBtn").addEventListener("click", async function () {
  const spinner = document.getElementById("spinner");
  const resultDiv = document.getElementById("formOutput");
  const usdDiv = document.getElementById("usdEquivalentField");
  resultDiv.innerHTML = "";
  usdDiv.innerHTML = "";
  if (!currentFile) {
    alert("Please upload an image or PDF.");
    return;
  }
  spinner.style.display = "block";
  try {
    const accessToken = await getAccessToken();
    const fileBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result;
        image = new Image();
        image.onload = () => resetView();
        image.src = base64;
        resolve(base64.split(",")[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(currentFile);
    });
    const body = {
      rawDocument: {
        content: fileBase64,
        mimeType: currentFile.type
      }
    };
    const response = await fetch("https://us-documentai.googleapis.com/v1/projects/599978429366/locations/us/processors/aedd21b8655c80af:process", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      body: JSON.stringify(body)
    });
    if (!response.ok) throw new Error("API request failed: " + (await response.text()));
    const data = await response.json();
    const fullText = data?.document?.text || "";
    document.getElementById("rawOcrText").value = fullText;

    const lines = fullText.split("\n").map(l => l.trim()).filter(l => l !== "");

    // --- Extraction Logic ---
    const fields = {
      restaurantName: "Not Found",
      billNumber: "Not Found",
      date: "Not Found",
      dueDate: "Not Found",
      totalAmount: "Not Found",
      currency: "Not Found",
      usdEquivalent: "Not Calculated"
    };

    // For legal/stamp documents:
    const legalFields = {
      certificateNo: "",
      certificateIssuedDate: "",
      accountReference: "",
      uniqueDocReference: "",
      purchasedBy: "",
      descriptionOfDocument: "",
      billOfExchangeNo: "",
      billOfExchangeDate: "",
      considerationPrice: "",
      stampDutyAmount: "",
      firstParty: "",
      secondParty: ""
    };

    // --- Restaurant/Store/Document Name Extraction ---
    fields.restaurantName = "Not Found";
    // 1️⃣ Highest priority — name after "Bill to"
    for (let i = 0; i < lines.length - 1; i++) {
      if (/bill to/i.test(lines[i]) && lines[i + 1]) {
        const next = lines[i + 1].trim();
        if (/^[A-Za-z\s]{4,}$/.test(next)) {
          fields.restaurantName = next;
          break;
        }
      }
    }
    // 2️⃣ If still not found — all caps style or name-like branding
    if (fields.restaurantName === "Not Found") {
      for (let i = 0; i < Math.min(10, lines.length); i++) {
        const line = lines[i].trim();
        if (
          /^[A-Z\s\-\.\&]{5,}$/.test(line) &&
          !/INVOICE|RECEIPT|DATE|BILL|AMOUNT|TOTAL|NUMBER|DESCRIPTION|ITEM|PRICE|RATE|TIME|TAX/i.test(line)
        ) {
          fields.restaurantName = line;
          break;
        }
        if (
          /(restaurant|hotel|cafe|mart|store|bakers|bikers|railway|ticket|journey|palace|handi|non[-\s]?judicial|certificate|government)/i.test(line)
        ) {
          fields.restaurantName = line;
          break;
        }
      }
    }
    // 3️⃣ Still not found — fallback to general name-looking lines
    if (fields.restaurantName === "Not Found") {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (
          /^[A-Z][a-z\s\.\&]{4,}$/.test(line) &&
          !/invoice|total|amount|date|bill|receipt|number|description|tax|payment/i.test(line)
        ) {
          fields.restaurantName = line;
          break;
        }
      }
    }

    // --- Bill Number Extraction (robust + multi-line support) ---
    fields.billNumber = "Not Found";
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      // 1. Strong inline match
      const inlineMatch = line.match(
        /(?:invoice|bill|receipt|uts|ticket|journey|pnr|po)[\s\-:]*#?\s*(number|no)?[:\-]?\s*([A-Z0-9\-]{4,})/i
      );
      if (inlineMatch) {
        const candidate = inlineMatch[2];
        if (!/^(indian|invoice|journey|ticket|does|require|signature)$/i.test(candidate)) {
          fields.billNumber = candidate;
          break;
        }
      }
      // 2. Label-only line — look ahead
      if (/^(uts|pnr|ticket|journey|invoice|bill)[\s\-:]*(number|no)?[:\-]?\s*$/i.test(line)) {
        for (let j = 1; j <= 3 && i + j < lines.length; j++) {
          const next = lines[i + j].trim();
          if (/^[A-Z0-9\-]{4,}$/.test(next) && !/^(indian|card|invoice|journey)$/i.test(next)) {
            fields.billNumber = next;
            break;
          }
        }
        if (fields.billNumber !== "Not Found") break;
      }
      // 3. Colon-prefixed values
      const prefixMatch = line.match(/^[:\-]([A-Z0-9\-]{4,})$/i);
      if (prefixMatch) {
        const candidate = prefixMatch[1];
        if (!/^(invoice|indian|signature)$/i.test(candidate)) {
          fields.billNumber = candidate;
          break;
        }
      }
      // 4. New: "Invoice#" label with value in next lines
      if (/^invoice[#:]?$/i.test(line)) {
        for (let j = 1; j <= 2 && i + j < lines.length; j++) {
          const possible = lines[i + j].trim();
          if (/^[0-9A-Z\-]{4,}$/.test(possible) && !/^(date|amount|signature|invoice)$/i.test(possible)) {
            fields.billNumber = possible;
            break;
          }
        }
        if (fields.billNumber !== "Not Found") break;
      }
      // ✅ 5. NEW: Split line — find potential values next to "Bill No" in mixed info line
      if (line.toLowerCase().includes("bill") && /[A-Z0-9]{4,}/.test(line)) {
        const tokens = line.split(/\s+/);
        for (const token of tokens) {
          if (
            /^[A-Z0-9\-]{4,}$/.test(token) &&
            !/^(waiter|date|time|tno|invoice|cash|bill|amount)$/i.test(token)
          ) {
            fields.billNumber = token;
            break;
          }
        }
        if (fields.billNumber !== "Not Found") break;
      }
    }
    // 6. Hyphenated fallback ID
    if (fields.billNumber === "Not Found") {
      for (let i = lines.length - 1; i >= 0; i--) {
        const match = lines[i].match(/(\d{6,}-\d{2,})/);
        if (match) {
          fields.billNumber = match[1];
          break;
        }
      }
    }
    // 7. Split label + value fallback
    if (fields.billNumber === "Not Found") {
      for (let i = 0; i < lines.length - 1; i++) {
        const current = lines[i].toLowerCase().trim();
        const next = lines[i + 1].trim();
        if (/bill\s*no[:\-]?\s*$/i.test(current)) {
          if (
            /^[A-Z0-9\-]{3,}$/.test(next) &&
            !/^(g\.?r\.?|name|date|room|amount|invoice)$/i.test(next)
          ) {
            fields.billNumber = next;
            break;
          }
        }
      }
    }

    // --- Date Extraction (robust for DD-MM-YY, DD/MM/YY, 20-May-18 etc) ---
    function isValidDateStr(d) {
      let match = d.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})(?:\s+\d{1,2}:\d{2}(\s*[APMapm]{2})?)?$/);
      if (match) {
        let day = parseInt(match[1], 10),
          month = parseInt(match[2], 10),
          year = parseInt(match[3], 10);
        if (year < 100) year += 2000;
        return day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 2000 && year <= 2100;
      }
      let wordMatch = d.match(
        /^(\d{1,2})[-\s](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-\s](\d{2,4})(?:\s+\d{1,2}:\d{2}\s*[APMapm]{2})?$/i
      );
      if (wordMatch) {
        let day = parseInt(wordMatch[1], 10),
          year = parseInt(wordMatch[3], 10);
        return day >= 1 && day <= 31 && year >= 2000 && year <= 2100;
      }
      return false;
    }
    let dateCandidates = [];
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      let dateMatch = line.match(/(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}(?:\s+\d{1,2}:\d{2}(?:\s*[APMapm]{2})?)?)/);
      if (dateMatch) dateCandidates.push({ val: dateMatch[1], idx: i, raw: line });
      let wordDate = line.match(
        /(\d{1,2}[-\s](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-\s]\d{2,4}(?:\s+\d{1,2}:\d{2}\s*[APMapm]{2})?)/i
      );
      if (wordDate) dateCandidates.push({ val: wordDate[1].replace(/\s+/g, " "), idx: i, raw: line });
    }
    // Also check for Invoice Date: 20-May-18 22:55
    for (let i = 0; i < lines.length; i++) {
      let match = lines[i].match(/invoice\s*date[:\s]*([0-9]{1,2}[-\s][A-Za-z]{3,9}[-\s][0-9]{2,4}(?:\s+\d{1,2}:\d{2})?)/i);
      if (match) dateCandidates.push({ val: match[1], idx: i, raw: lines[i] });
    }
    let pickedDate = "";
    for (let cand of dateCandidates) {
      if (/\d{1,2}:\d{2}/.test(cand.val) && isValidDateStr(cand.val)) {
        pickedDate = cand.val;
        break;
      }
    }
    if (!pickedDate) {
      for (let cand of dateCandidates) {
        if (isValidDateStr(cand.val)) {
          pickedDate = cand.val;
          break;
        }
      }
    }
    // --- Fuzzy fallback: fix partial dates like "206-25" to "12-06-2025"
    if (!pickedDate) {
      for (let i = 0; i < lines.length; i++) {
        let fuzzyMatch = lines[i].match(/date[:\s]*([0-9]{2,4})[-\/\.]?([0-9]{1,2})[-\/\.]?([0-9]{2,4})/i);
        if (fuzzyMatch) {
          let parts = fuzzyMatch.slice(1, 4).map(p => p.padStart(2, "0"));
          let [p1, p2, p3] = parts;
          // Attempt to reorder: ensure DD-MM-YYYY format
          let possibleDates = [
            `${p1}-${p2}-${p3}`, // as-is
            `${p2}-${p1}-${p3}`, // swapped
            `${p2}-${p3}-${p1}` // alternate
          ];
          for (let d of possibleDates) {
            if (isValidDateStr(d)) {
              pickedDate = d;
              break;
            }
          }
          if (pickedDate) break;
        }
      }
    }
    fields.date = pickedDate || "Not Found";

    // --- Due Date Extraction ---
    for (let i = 0; i < lines.length; i++) {
      // Inline pattern
      let match = lines[i].match(/due\s*date[:\s]*([0-9]{1,2}[\/\-.][0-9]{1,2}[\/\-.][0-9]{2,4})/i);
      if (match) {
        fields.dueDate = match[1];
        break;
      }
      // "Due Date" label with value on next line
      if (/due\s*date/i.test(lines[i]) && lines[i + 1]) {
        let nextLine = lines[i + 1].match(/([0-9]{1,2}[\/\-.][0-9]{1,2}[\/\-.][0-9]{2,4})/);
        if (nextLine) {
          fields.dueDate = nextLine[1];
          break;
        }
      }
    }

    // --- Total Amount Extraction (robust for all types, including "TOTAL Rs." on next line) ---
    let totalAmount = null;
    let currencySymbol = "";
    // 1. Prefer UPY Payment, Amount Received, Amount Paid (first occurrence, skip "Saved"/"MRP")
    for (let i = 0; i < lines.length; i++) {
      if (/saved|mrp/i.test(lines[i])) continue;
      let match = lines[i].match(/(?:UPY Payment|Amount Received|Amount Paid|Total Amount|Total|Grand Total)[:\s]*([₹$€]?\s*\d{1,6}(?:,\d{3})*(?:\.\d{2})?)/i);
      if (match) {
        totalAmount = match[1].replace(/[₹$€\s,]/g, "");
        break;
      }
    }
    // 2. Prefer "TOTAL Rs." line (thermal, supermarket, etc.)
    for (let i = 0; i < lines.length; i++) {
      let match = lines[i].match(/TOTAL\s*Rs\.?\s*([0-9,]+\.\d{2})/i);
      if (match) {
        let num = parseFloat(match[1].replace(/,/g, ""));
        if (!isNaN(num) && (!totalAmount || num > parseFloat(totalAmount))) {
          totalAmount = num.toFixed(2);
        }
      }
    }
    // 3. Special handling for "TOTAL" and "Rs." on separate lines (thermal bills)
    if (!totalAmount) {
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^TOTAL$/i.test(lines[i]) && /Rs\./i.test(lines[i + 1])) {
          let match = lines[i + 1].match(/Rs\.?\s*([0-9,]+\.\d{2})/i);
          if (match) {
            let num = parseFloat(match[1].replace(/,/g, ""));
            if (!isNaN(num)) {
              totalAmount = num.toFixed(2);
              break;
            }
          }
        }
      }
    }
    // 4. "Total:" line followed by number in next line or inline
    if (!totalAmount) {
      for (let i = 0; i < lines.length; i++) {
        if (/total/i.test(lines[i]) && lines[i + 1]) {
          let nextLineNum = lines[i + 1].match(/^([₹$€]?\s*\d{1,6}(?:,\d{3})*(?:\.\d{2})?)/);
          if (nextLineNum) {
            totalAmount = nextLineNum[1].replace(/[₹$€\s,]/g, "");
            break;
          }
        }
        let inline = lines[i].match(/total[:\s]+([₹$€]?\s*\d{1,6}(?:,\d{3})*(?:\.\d{2})?)/i);
        if (inline) {
          totalAmount = inline[1].replace(/[₹$€\s,]/g, "");
          break;
        }
      }
    }
    // Step 5.5: Highest value currency scan
    if (!totalAmount) {
      let max = 0;
      for (let i = 0; i < lines.length; i++) {
        const matches = lines[i].match(/([$₹€])\s*([0-9,]+\.\d{2})/g);
        if (matches) {
          matches.forEach(entry => {
            const parts = entry.match(/([$₹€])\s*([0-9,]+\.\d{2})/);
            if (parts) {
              const symbol = parts[1];
              const num = parseFloat(parts[2].replace(/,/g, ""));
              if (!isNaN(num) && num > max && num > 10 && num < 1000000) {
                max = num;
                currencySymbol = symbol || currencySymbol;
              }
            }
          });
        }
      }
      if (max) totalAmount = max.toFixed(2);
    }
    // Step 5: "Rs. 01" etc.
    if (!totalAmount) {
      for (let i = 0; i < lines.length; i++) {
        if (/saved|mrp/i.test(lines[i])) continue;
        let match = lines[i].match(/Rs\.?\s*:?([0-9]+(?:\.\d{2})?)/i);
        if (match) {
          totalAmount = match[1];
          break;
        }
      }
    }
    // 6. Fallback: pick the largest plausible number in the last 5 lines
    if (!totalAmount) {
      let max = 0;
      for (let i = lines.length - 5; i < lines.length; i++) {
        let matches = lines[i] && lines[i].match(/\d{2,6}(?:\.\d{2})?/g);
        if (matches) {
          matches.forEach(val => {
            let num = parseFloat(val.replace(/,/g, ""));
            if (!isNaN(num) && num > max && num < 10000000) max = num;
          });
        }
      }
      if (max) totalAmount = max.toFixed(2);
    }
    // Final safety filter: avoid incorrect small values like "01"...
    if (totalAmount && parseFloat(totalAmount) < 10) {
      totalAmount = null; // discard unreliable small values
    }
    fields.totalAmount = totalAmount ? `${currencySymbol || ""}${parseFloat(totalAmount).toFixed(2)}` : "Not Found";

    // --- Currency Extraction ---
    let currencyMatch = fullText.match(/(?:Total|Grand Total|Amount)[^\n]*?([₹$€]|INR|USD|EUR|GBP|JPY|CNY)/i);
    if (currencyMatch) {
      fields.currency = currencyMatch[1].replace(/[^A-Z₹$€]/gi, "").toUpperCase();
    } else if (fields.totalAmount.startsWith("₹")) {
      fields.currency = "INR";
    } else if (fields.totalAmount.startsWith("$")) {
      fields.currency = "USD";
    } else if (fields.totalAmount.startsWith("€")) {
      fields.currency = "EUR";
    } else {
      fields.currency = "Not Found";
    }

    // --- USD Equivalent Calculation ---
    if (fields.currency !== "Not Found" && fields.totalAmount !== "Not Found") {
      const amountNum = parseFloat(fields.totalAmount.replace(/[^\d.]/g, ""));
      if (!isNaN(amountNum)) {
        let currencyCode = fields.currency;
        if (currencyCode === "₹") currencyCode = "INR";
        if (currencyCode === "$") currencyCode = "USD";
        if (currencyCode === "€") currencyCode = "EUR";
        if (currencyCode === "USD") {
          fields.usdEquivalent = amountNum.toFixed(2);
          usdDiv.textContent = `USD Equivalent: $${fields.usdEquivalent}`;
        } else {
          fetch(`https://api.exchangerate-api.com/v4/latest/${currencyCode}`)
            .then(res => res.json())
            .then(data => {
              if (data && data.rates && data.rates.USD) {
fields.usdEquivalent = (amountNum * data.rates.USD).toFixed(2);
usdDiv.textContent = `USD Equivalent: $${fields.usdEquivalent}`;

// 🔥 Update the input field after async conversion
const usdInput = document.querySelector('input[name="usdEquivalentField"]');
if (usdInput) usdInput.value = fields.usdEquivalent;
              }
            })
.catch(() => {
  fields.usdEquivalent = "Conversion Failed";
  usdDiv.textContent = "USD Equivalent: Conversion Failed";

  // 🔥 Also update the input field with fallback
  const usdInput = document.querySelector('input[name="usdEquivalentField"]');
  if (usdInput) usdInput.value = fields.usdEquivalent;
});
        }
      }
    }

    // --- Item Extraction (thermal, supermarket, etc.) ---
    const items = [];
    let itemHeaderIdx = lines.findIndex(l => /item/i.test(l) && /qty/i.test(l) && /rate|price/i.test(l));
    if (itemHeaderIdx !== -1) {
      for (let i = itemHeaderIdx + 1; i < lines.length; i++) {
        if (/subtotal|sub total|total|thank you/i.test(lines[i])) break;
        let m = lines[i].match(/^(.+?)\s+(\d+)\s+([\d,.]+)\s+([\d,.]+)$/);
        if (m) {
          items.push({
            name: m[1],
            quantity: m[2],
            rate: m[3].replace(/,/g, ""),
            amount: m[4].replace(/,/g, "")
          });
        } else {
          if (i + 1 < lines.length) {
            let m2 = lines[i + 1].match(/^(\d+)\s+([\d,.]+)\s+([\d,.]+)$/);
            if (m2) {
              items.push({
                name: lines[i],
                quantity: m2[1],
                rate: m2[2].replace(/,/g, ""),
                amount: m2[3].replace(/,/g, "")
              });
              i++;
            }
          }
        }
      }
    }
    // --- Additional Pattern: Single-line index + multi-line items
    for (let i = 0; i < lines.length - 4; i++) {
      if (
        /^\d{1,3}$/.test(lines[i]) &&
        /^[A-Za-z\s]{3,}$/.test(lines[i + 1]) &&
        /^\$?\s*\d{1,5}(?:\.\d{2})?$/.test(lines[i + 2]) &&
        /^\d+$/.test(lines[i + 3]) &&
        /^\$?\s*\d{1,6}(?:\.\d{2})?$/.test(lines[i + 4])
      ) {
        const name = lines[i + 1];
        const rate = lines[i + 2].replace(/[^0-9.]/g, "");
        const quantity = lines[i + 3];
        const amount = lines[i + 4].replace(/[^0-9.]/g, "");
        items.push({ name, quantity, rate, amount });
        i += 4;
      }
    }

    // --- Legal/Stamp Paper Extraction ---
    function extractField(label, lines, i, valueRegex, fallbackRegex, type) {
      let sameLine = lines[i].replace(/\s+/g, " ");
      let val = "";
      if (valueRegex) {
        let match = sameLine.match(valueRegex);
        if (match && match[1]) val = match[1].trim();
      }
      if (!val) {
        for (let j = 1; j <= 3 && i + j < lines.length; j++) {
          let nextLine = lines[i + j].trim();
          if (fallbackRegex) {
            let match = nextLine.match(fallbackRegex);
            if (match && match[1]) {
              val = match[1].trim();
              break;
            }
          }
          if (
            nextLine &&
            !/^(certificate|account|unique|purchased|description|bill|date|consideration|stamp|first|second|party|amount|reference|by|paid|duty|no\.?|issued|article|bond|description|government|of|rs\.?)/i.test(
              nextLine
            )
          ) {
            val = nextLine;
            break;
          }
        }
      }
      if (type === "amount") {
        if (!/^(\d{1,6}([.,]\d{2})?|(\(\w+\)))$/.test(val)) val = "";
      }
      if (type === "code") {
        if (!/^[A-Z0-9\-\/]+$/i.test(val)) val = "";
      }
      if (type === "name") {
        if (/^[A-Z0-9\-\/]+$/i.test(val) || /IN-GJ/i.test(val)) val = "";
      }
      return val;
    }
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      if (/certificate\s*no/i.test(line))
        legalFields.certificateNo = extractField(
          "certificate no",
          lines,
          i,
          /certificate\s*no\.?\s*([A-Z0-9\-]+)/i,
          null,
          "code"
        );
      if (/certificate\s*issued\s*date/i.test(line))
        legalFields.certificateIssuedDate = extractField(
          "certificate issued date",
          lines,
          i,
          /certificate issued date\s*:?([\w\s\-:]+)/i
        );
      if (/account\s*reference/i.test(line))
        legalFields.accountReference = extractField("account reference", lines, i, null, null, "code");
      if (/unique\s*doc/i.test(line))
        legalFields.uniqueDocReference = extractField(
          "unique doc reference",
          lines,
          i,
          /unique doc\.? reference\s*:?([A-Z0-9\-]+)/i,
          null,
          "code"
        );
      if (/purchased\s*by/i.test(line))
        legalFields.purchasedBy = extractField("purchased by", lines, i, null, null, "name");
      if (/description\s*of\s*document/i.test(line))
        legalFields.descriptionOfDocument = extractField("description of document", lines, i);
      if (/bill\s*of\s*exchange\s*no/i.test(line))
        legalFields.billOfExchangeNo = extractField("bill of exchange no", lines, i, null, null, "code");
      if (/bill\s*of\s*exchange\s*date/i.test(line))
        legalFields.billOfExchangeDate = extractField("bill of exchange date", lines, i);
      if (/consideration\s*price/i.test(line))
        legalFields.considerationPrice = extractField("consideration price", lines, i, null, null, "amount");
      if (/stamp\s*duty\s*amount/i.test(line))
        legalFields.stampDutyAmount = extractField("stamp duty amount", lines, i, null, null, "amount");
      if (/first\s*party/i.test(line))
        legalFields.firstParty = extractField("first party", lines, i, null, null, "name");
      if (/second\s*party/i.test(line))
        legalFields.secondParty = extractField("second party", lines, i, null, null, "name");
    }

    // --- Output ---
let html = `
  <label><b>Name:</b>
    <input type="text" name="restaurantName" value="${fields.restaurantName.replace(/"/g, '&quot;')}" class="edit-field" />
  </label><br>
  <label><b>Bill Number:</b>
    <input type="text" name="billNumber" value="${fields.billNumber.replace(/"/g, '&quot;')}" class="edit-field" />
  </label><br>
  <label><b>Date:</b>
    <input type="text" name="date" value="${fields.date.replace(/"/g, '&quot;')}" class="edit-field" />
  </label><br>
  <label><b>Due Date:</b>
    <input type="text" name="dueDate" value="${fields.dueDate ? fields.dueDate.replace(/"/g, '&quot;') : ''}" class="edit-field" />
  </label><br>
  <label><b>Total Amount:</b>
    <input type="text" name="totalAmount" value="${fields.totalAmount.replace(/"/g, '&quot;')}" class="edit-field" />
  </label><br>
  <label><b>Currency:</b>
    <input type="text" name="currency" value="${fields.currency.replace(/"/g, '&quot;')}" class="edit-field" />
  </label><br>
  <label><b>USD Equivalent:</b>
    <input type="text" name="usdEquivalentField" value="${fields.usdEquivalent.replace(/"/g, '&quot;')}" class="edit-field" />
  </label><br>
`;

// Editable items table
if (items.length) {
  html += `<b>Items:</b><br><table border="1" cellpadding="2" style="border-collapse:collapse;width:100%"><tr><th>Name</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>`;
  items.forEach((item, idx) => {
    html += `<tr>
      <td><input type="text" name="item_name_${idx}" value="${item.name.replace(/"/g, '&quot;')}" class="edit-field" /></td>
      <td><input type="text" name="item_qty_${idx}" value="${item.quantity.replace(/"/g, '&quot;')}" class="edit-field" /></td>
      <td><input type="text" name="item_rate_${idx}" value="${item.rate.replace(/"/g, '&quot;')}" class="edit-field" /></td>
      <td><input type="text" name="item_amt_${idx}" value="${item.amount.replace(/"/g, '&quot;')}" class="edit-field" /></td>
    </tr>`;
  });
  html += `</table>`;
}

// Editable legal fields
const legalFieldLabels = {
  certificateNo: "Certificate No",
  certificateIssuedDate: "Certificate Issued Date",
  accountReference: "Account Reference",
  uniqueDocReference: "Unique Doc Reference",
  purchasedBy: "Purchased By",
  descriptionOfDocument: "Description Of Document",
  billOfExchangeNo: "Bill Of Exchange No",
  billOfExchangeDate: "Bill Of Exchange Date",
  considerationPrice: "Consideration Price",
  stampDutyAmount: "Stamp Duty Amount",
  firstParty: "First Party",
  secondParty: "Second Party"
};
let anyLegal = Object.values(legalFields).some(v => v);
if (anyLegal) {
  html += `<b>Legal/Stamp Paper Fields:</b><br>`;
  for (const [key, label] of Object.entries(legalFieldLabels)) {
    html += `<label><b>${label}:</b>
      <input type="text" name="${key}" value="${legalFields[key] ? legalFields[key].replace(/"/g, '&quot;') : ''}" class="edit-field" />
    </label><br>`;
  }
}

resultDiv.innerHTML = html;
// 🔁 Auto-convert USD when currency field is manually changed
document.querySelector('input[name="currency"]').addEventListener("input", async function () {
  const newCurrency = this.value.trim().toUpperCase();
  const amountStr = document.querySelector('input[name="totalAmount"]').value.trim();
  const amountNum = parseFloat(amountStr.replace(/[^\d.]/g, ""));
  const usdInput = document.querySelector('input[name="usdEquivalentField"]');
  const usdLabel = document.getElementById("usdEquivalentField");

  if (!newCurrency || isNaN(amountNum)) return;

  if (newCurrency === "USD") {
    const val = amountNum.toFixed(2);
    usdInput.value = val;
    usdLabel.textContent = `USD Equivalent: $${val}`;
    return;
  }

  try {
    const res = await fetch(`https://api.exchangerate-api.com/v4/latest/${newCurrency}`);
    const data = await res.json();
    if (data && data.rates && data.rates.USD) {
      const usdVal = (amountNum * data.rates.USD).toFixed(2);
      usdInput.value = usdVal;
    }
  } catch (err) {
    usdInput.value = "Conversion Failed";
    usdLabel.textContent = "USD Equivalent: Conversion Failed";
  }
});

// Optional: handle form submission
document.getElementById('ocrEditForm').onsubmit = function(e) {
  e.preventDefault();
  const formData = new FormData(this);
  // You can now access all edited fields, e.g.:
  // formData.get('restaurantName'), formData.get('item_name_0'), etc.
  alert("Edited data captured! You can now process or save it.");
};
  } catch (err) {
    alert("Error: " + err.message);
  } finally {
    spinner.style.display = "none";
  }
});

document.addEventListener('keydown', function(e) {
  const step = 30; // pixels per key press
  let moved = false;
  if (e.key === "ArrowLeft") { panX -= step; moved = true; }
  if (e.key === "ArrowRight") { panX += step; moved = true; }
  if (e.key === "ArrowUp") { panY -= step; moved = true; }
  if (e.key === "ArrowDown") { panY += step; moved = true; }
  if (moved) {
    if (pdfPage) applyPdfTransform();
    else applyTransform();
    e.preventDefault();
  }
});
function renderOcrOverlay(ocrRegions) {
  const overlay = document.getElementById('ocrOverlay');
  overlay.innerHTML = '';
  overlay.style.pointerEvents = 'auto'; // Allow interaction

  // For each region from OCR (must include text and bounding box)
  ocrRegions.forEach(region => {
    const { text, bbox } = region; // bbox: {x, y, width, height} in pixels relative to preview
    const div = document.createElement('div');
    div.className = 'text-region';
    div.draggable = true;
    div.style.left = bbox.x + 'px';
    div.style.top = bbox.y + 'px';
    div.style.width = bbox.width + 'px';
    div.style.height = bbox.height + 'px';
    div.title = text; // Show text on hover

    // Drag events
    div.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/plain', text);
      div.classList.add('dragging');
    });
    div.addEventListener('dragend', e => {
      div.classList.remove('dragging');
    });

    overlay.appendChild(div);
  });

  // Enable drop on all .edit-field inputs
  document.querySelectorAll('.edit-field').forEach(input => {
    input.addEventListener('dragover', e => {
      e.preventDefault();
      input.classList.add('drag-over');
    });
    input.addEventListener('dragleave', e => {
      input.classList.remove('drag-over');
    });
    input.addEventListener('drop', e => {
      e.preventDefault();
      input.value = e.dataTransfer.getData('text/plain');
      input.classList.remove('drag-over');
    });
  });
}
