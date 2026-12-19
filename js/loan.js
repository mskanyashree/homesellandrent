(function () {
  "use strict";

  const banks = [
    { name: "SBI", rateMin: 8.50, rateMax: 9.65, tenure: 30, fee: "Up to 0.35% of loan amount (minimum/maximum may apply)" },
    { name: "HDFC Bank", rateMin: 8.75, rateMax: 9.95, tenure: 30, fee: "Up to 0.50% of loan amount" },
    { name: "ICICI Bank", rateMin: 8.75, rateMax: 9.80, tenure: 30, fee: "Up to 0.50% of loan amount" },
    { name: "Canara Bank", rateMin: 8.50, rateMax: 10.25, tenure: 30, fee: "Up to 0.50% of loan amount" },
    { name: "Bank of Baroda", rateMin: 8.40, rateMax: 10.60, tenure: 30, fee: "Up to 0.50% of loan amount" }
  ];
  const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });
  const formatMoney = (amount) => currency.format(Math.round(amount));
  const DOCUMENT_CHECKLIST_KEY = "eh-loan-document-checklist";
  let chart = null;

  function monthlyPayment(principal, annualRate, years) {
    const months = years * 12;
    const rate = annualRate / 1200;
    if (!principal || !months) return 0;
    if (!rate) return principal / months;
    const factor = Math.pow(1 + rate, months);
    return principal * rate * factor / (factor - 1);
  }

  function renderBanks() {
    const cards = document.getElementById("bank-partners");
    const tbody = document.getElementById("bank-comparison");
    if (!cards || !tbody) return;

    cards.replaceChildren(...banks.map((bank) => {
      const card = document.createElement("article");
      card.className = "bank-card";
      const title = document.createElement("h3");
      title.textContent = bank.name;
      const rate = document.createElement("p");
      rate.className = "bank-rate";
      rate.textContent = `${bank.rateMin.toFixed(2)}% – ${bank.rateMax.toFixed(2)}%`;
      const details = document.createElement("dl");
      [
        ["Interest rate range", `${bank.rateMin.toFixed(2)}% – ${bank.rateMax.toFixed(2)}%`],
        ["Maximum tenure", `${bank.tenure} years`],
        ["Processing fee", bank.fee]
      ].forEach(([label, value]) => {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = value;
        details.append(term, description);
      });
      const apply = document.createElement("button");
      apply.className = "btn btn-small";
      apply.type = "button";
      apply.textContent = "Apply Now";
      apply.addEventListener("click", () => {
        document.getElementById("apply").scrollIntoView({ behavior: "smooth" });
        document.getElementById("apply-name").focus({ preventScroll: true });
      });
      card.append(title, rate, details, apply);
      return card;
    }));

    const sortedBanks = banks.slice().sort((first, second) => first.rateMin - second.rateMin || first.name.localeCompare(second.name));
    tbody.replaceChildren(...sortedBanks.map((bank) => {
      const row = document.createElement("tr");
      [bank.name, `${bank.rateMin.toFixed(2)}% – ${bank.rateMax.toFixed(2)}%`, `${bank.tenure} years`, bank.fee].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      });
      return row;
    }));
  }

  function updateEmi() {
    const amountInput = document.getElementById("loan-amount");
    const rateInput = document.getElementById("loan-rate");
    const tenureInput = document.getElementById("loan-tenure");
    if (!amountInput || !rateInput || !tenureInput) return;

    const principal = Number(amountInput.value);
    const rate = Number(rateInput.value);
    const years = Number(tenureInput.value);
    const emi = monthlyPayment(principal, rate, years);
    const totalPayment = emi * years * 12;
    const interest = Math.max(0, totalPayment - principal);

    document.getElementById("loan-amount-value").textContent = formatMoney(principal);
    document.getElementById("loan-rate-value").textContent = `${rate.toFixed(2)}%`;
    document.getElementById("loan-tenure-value").textContent = `${years} years`;
    document.getElementById("monthly-emi").textContent = formatMoney(emi);
    document.getElementById("total-interest").textContent = formatMoney(interest);
    document.getElementById("total-payment").textContent = formatMoney(totalPayment);

    if (chart) {
      chart.data.datasets[0].data = [principal, interest];
      chart.update();
    } else {
      document.getElementById("chart-fallback").hidden = false;
    }
  }

  function setupChart() {
    if (typeof window.Chart !== "function") {
      document.getElementById("chart-fallback").hidden = false;
      return;
    }
    const context = document.getElementById("emi-chart").getContext("2d");
    chart = new window.Chart(context, {
      type: "doughnut",
      data: {
        labels: ["Principal", "Interest"],
        datasets: [{
          data: [0, 0],
          backgroundColor: ["#1768b2", "#a9cfee"],
          borderColor: ["#ffffff", "#ffffff"],
          borderWidth: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        plugins: {
          legend: { position: "bottom", labels: { usePointStyle: true, padding: 18 } },
          tooltip: {
            callbacks: {
              label(contextItem) {
                return `${contextItem.label}: ${formatMoney(contextItem.raw)}`;
              }
            }
          }
        }
      }
    });
  }

  function setupEligibility() {
    const form = document.getElementById("eligibility-form");
    const result = document.getElementById("eligibility-result");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const income = Number(form.elements.income.value);
      const existingEmis = Number(form.elements.emis.value);
      const age = Number(form.elements.age.value);
      const years = Number(form.elements.tenure.value);
      if (![income, existingEmis, age, years].every(Number.isFinite) || income <= 0 || existingEmis < 0 || age < 18 || age > 70 || years < 1 || age + years > 70) {
        result.textContent = "Please enter valid details. The requested tenure should end by age 70 for this estimate.";
        result.className = "eligibility-result is-error";
        return;
      }

      const affordableEmi = income * 0.4 - existingEmis;
      if (affordableEmi <= 0) {
        result.textContent = "Based on this simple estimate, no additional EMI capacity remains. A bank can assess your full profile.";
        result.className = "eligibility-result is-error";
        return;
      }
      const monthlyRate = 8.5 / 1200;
      const months = years * 12;
      const factor = Math.pow(1 + monthlyRate, months);
      // Demonstration estimate: total EMIs are capped at 40% of income, using a fixed 8.5% rate.
      const eligibleAmount = affordableEmi * (factor - 1) / (monthlyRate * factor);
      result.textContent = `Estimated eligible amount: ${formatMoney(eligibleAmount)} (illustrative only).`;
      result.className = "eligibility-result is-success";
    });
  }

  function setAmountFromQuery() {
    const amount = Number(new URLSearchParams(window.location.search).get("amount"));
    if (!Number.isFinite(amount) || amount <= 0) return;
    const slider = document.getElementById("loan-amount");
    const min = Number(slider.min);
    const max = Number(slider.max);
    const step = Number(slider.step);
    const clamped = Math.min(max, Math.max(min, amount));
    slider.value = String(min + Math.round((clamped - min) / step) * step);
    const applicationAmount = document.getElementById("apply-amount");
    if (applicationAmount) applicationAmount.value = String(Math.round(amount));
  }

  function setupApplicationForm() {
    const form = document.getElementById("loan-application-form");
    const status = document.getElementById("loan-apply-status");
    const queryAmount = Number(new URLSearchParams(window.location.search).get("amount"));
    if (Number.isFinite(queryAmount) && queryAmount >= 100000 && queryAmount <= 100000000) {
      document.getElementById("apply-amount").value = String(Math.round(queryAmount));
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) {
        status.textContent = "Please complete all fields with valid contact details.";
        status.className = "loan-apply-status is-error";
        return;
      }
      const entry = {
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        email: form.elements.email.value.trim(),
        city: form.elements.city.value.trim(),
        loanAmount: Number(form.elements.loanAmount.value)
      };
      if (!entry.name || !entry.phone || !entry.email || !entry.city || !Number.isFinite(entry.loanAmount) || entry.loanAmount < 100000) {
        status.textContent = "Please check each field and enter a valid loan amount of at least ₹1,00,000.";
        status.className = "loan-apply-status is-error";
        return;
      }

      let requests;
      try {
        const saved = window.localStorage.getItem("eh-loan-requests");
        requests = saved ? JSON.parse(saved) : [];
        if (!Array.isArray(requests)) throw new TypeError("Saved loan requests are not a list.");
        requests.push(entry);
        window.localStorage.setItem("eh-loan-requests", JSON.stringify(requests));
      } catch (error) {
        console.error("Could not save loan request in local storage.", error);
        status.textContent = "Your request could not be saved in this browser. Check local storage and try again.";
        status.className = "loan-apply-status is-error";
        return;
      }

      form.reset();
      status.textContent = "Thank you. Your request has been saved in this browser. No bank has been contacted.";
      status.className = "loan-apply-status is-success";
    });
  }

  function setupDocumentChecklist() {
    const section = document.getElementById("loan-documents");
    if (!section) return;
    const applicantType = document.getElementById("loan-applicant-type");
    const checkboxes = Array.from(section.querySelectorAll("[data-document-id]"));
    const groups = Array.from(section.querySelectorAll("[data-document-group]"));
    const progress = document.getElementById("loan-document-progress");
    const progressText = document.getElementById("loan-document-progress-text");
    const status = document.getElementById("loan-document-storage-status");
    let saved = { applicantType: applicantType.value, checked: {} };

    try {
      const stored = window.localStorage.getItem(DOCUMENT_CHECKLIST_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new TypeError("Saved loan document checklist is invalid.");
        }
        if (parsed.applicantType === "salaried" || parsed.applicantType === "self-employed") {
          saved.applicantType = parsed.applicantType;
        }
        if (parsed.checked && typeof parsed.checked === "object" && !Array.isArray(parsed.checked)) {
          saved.checked = parsed.checked;
        }
      }
    } catch (error) {
      console.error("Could not load the home loan document checklist.", error);
      status.textContent = "Saved checklist could not be loaded. Your current checklist can still be saved.";
      status.className = "loan-apply-status is-error";
    }

    applicantType.value = saved.applicantType;
    checkboxes.forEach((checkbox) => {
      checkbox.checked = saved.checked[checkbox.dataset.documentId] === true;
    });

    function updateChecklist() {
      groups.forEach((group) => {
        const groupName = group.dataset.documentGroup;
        group.hidden = groupName === "salaried" || groupName === "self-employed"
          ? groupName !== applicantType.value
          : false;
      });
      const activeCheckboxes = checkboxes.filter((checkbox) => {
        const groupName = checkbox.closest("[data-document-group]").dataset.documentGroup;
        return groupName === "common" || groupName === "property" || groupName === applicantType.value;
      });
      const ready = activeCheckboxes.filter((checkbox) => checkbox.checked).length;
      progress.max = activeCheckboxes.length;
      progress.value = ready;
      progressText.textContent = `${ready} of ${activeCheckboxes.length} documents ready`;
    }

    function saveChecklist() {
      const checked = Object.fromEntries(checkboxes.map((checkbox) => [
        checkbox.dataset.documentId,
        checkbox.checked
      ]));
      try {
        window.localStorage.setItem(DOCUMENT_CHECKLIST_KEY, JSON.stringify({
          applicantType: applicantType.value,
          checked
        }));
        status.textContent = "Checklist saved on this device.";
        status.className = "loan-apply-status is-success";
      } catch (error) {
        console.error("Could not save the home loan document checklist.", error);
        status.textContent = "Checklist could not be saved in this browser. Check available storage and try again.";
        status.className = "loan-apply-status is-error";
      }
    }

    applicantType.addEventListener("change", () => {
      updateChecklist();
      saveChecklist();
    });
    checkboxes.forEach((checkbox) => {
      checkbox.addEventListener("change", () => {
        updateChecklist();
        saveChecklist();
      });
    });
    updateChecklist();
  }

  function initialize() {
    renderBanks();
    setupChart();
    setAmountFromQuery();
    ["loan-amount", "loan-rate", "loan-tenure"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateEmi);
    });
    updateEmi();
    setupEligibility();
    setupApplicationForm();
    setupDocumentChecklist();
  }

  initialize();
})();
