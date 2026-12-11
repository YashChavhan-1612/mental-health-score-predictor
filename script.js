(() => {
  "use strict";

  const CIRCUMFERENCE = 2 * Math.PI * 88; // 552.92
  const STATIC_DEV_PORTS = new Set(["5500", "5501", "5173", "3000", "4173"]);
  const DEFAULT_API_URL =
    window.location.protocol.startsWith("http") && !STATIC_DEV_PORTS.has(window.location.port)
      ? window.location.origin
      : "http://127.0.0.1:8000";

  const STORAGE_KEYS = {
    theme: "mindpulse_theme",
    apiUrl: "mindpulse_api_url",
    demoMode: "mindpulse_demo_mode",
    history: "mindpulse_history",
  };

  const PRESETS = {
    balanced: {
      age: 21,
      gender: "Female",
      academic_level: "Undergraduate",
      country: "India",
      most_used_platform: "LinkedIn",
      purpose_of_use: "Education",
      avg_daily_usage_hours: 2.8,
      daily_unlocks: 95,
      study_hours: 5.4,
      physical_activity_hours: 1.8,
      sleep_hours_per_night: 7.8,
      stress_level: "Low",
    },
    strained: {
      age: 20,
      gender: "Male",
      academic_level: "Undergraduate",
      country: "USA",
      most_used_platform: "TikTok",
      purpose_of_use: "Entertainment",
      avg_daily_usage_hours: 7.4,
      daily_unlocks: 240,
      study_hours: 1.2,
      physical_activity_hours: 0.8,
      sleep_hours_per_night: 5.1,
      stress_level: "Very High",
    },
    active: {
      age: 23,
      gender: "Female",
      academic_level: "Graduate",
      country: "Canada",
      most_used_platform: "YouTube",
      purpose_of_use: "Education",
      avg_daily_usage_hours: 2.2,
      daily_unlocks: 82,
      study_hours: 5.8,
      physical_activity_hours: 2.5,
      sleep_hours_per_night: 8.4,
      stress_level: "Low",
    },
  };

  const DEFAULTS = {
    age: 21,
    gender: "Male",
    academic_level: "Undergraduate",
    country: "Other",
    most_used_platform: "Instagram",
    purpose_of_use: "Entertainment",
    avg_daily_usage_hours: 4.5,
    daily_unlocks: 145,
    study_hours: 4.0,
    physical_activity_hours: 1.5,
    sleep_hours_per_night: 7.2,
    stress_level: "Medium",
  };

  // DOM Elements
  const form = document.getElementById("predictorForm");
  const predictBtn = document.getElementById("predictBtn");
  const predictBtnLabel = document.getElementById("predictBtnLabel");
  const resetBtn = document.getElementById("resetBtn");
  const themeToggle = document.getElementById("themeToggle");

  const apiStatusBtn = document.getElementById("apiStatusBtn");
  const apiStatusText = document.getElementById("apiStatusText");
  const apiPopover = document.getElementById("apiPopover");
  const closeApiPopover = document.getElementById("closeApiPopover");
  const apiUrlInput = document.getElementById("apiUrlInput");
  const saveApiUrlBtn = document.getElementById("saveApiUrl");
  const demoModeToggle = document.getElementById("demoModeToggle");

  const gaugeProgress = document.getElementById("gaugeProgress");
  const gaugeStopStart = document.getElementById("gaugeStopStart");
  const gaugeStopEnd = document.getElementById("gaugeStopEnd");
  const scoreValueEl = document.getElementById("scoreValue");
  const tierBadgeEl = document.getElementById("tierBadge");
  const resultSummaryEl = document.getElementById("resultSummary");
  const sourceBadgeEl = document.getElementById("predictionSourceBadge");
  const apiAlertEl = document.getElementById("apiAlert");
  const apiAlertTitleEl = document.getElementById("apiAlertTitle");
  const apiAlertMsgEl = document.getElementById("apiAlertMsg");
  const enablePreviewBtn = document.getElementById("enablePreviewBtn");
  const factorListEl = document.getElementById("factorList");
  const insightsListEl = document.getElementById("insightsList");
  const historyListEl = document.getElementById("historyList");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");

  // 24h Bar Elements
  const totalHoursText = document.getElementById("totalHoursText");
  const barSleep = document.getElementById("barSleep");
  const barStudy = document.getElementById("barStudy");
  const barUsage = document.getElementById("barUsage");
  const barActivity = document.getElementById("barActivity");

  // Slider/Input pairs
  const RANGE_PAIRS = [
    { slider: "ageSlider", input: "ageInput", display: "ageDisplay", decimals: 0 },
    { slider: "usageSlider", input: "usageInput", display: "usageDisplay", decimals: 1 },
    { slider: "unlocksSlider", input: "unlocksInput", display: "unlocksDisplay", decimals: 0 },
    { slider: "studySlider", input: "studyInput", display: "studyDisplay", decimals: 1 },
    { slider: "activitySlider", input: "activityInput", display: "activityDisplay", decimals: 1 },
    { slider: "sleepSlider", input: "sleepInput", display: "sleepDisplay", decimals: 1 },
  ];

  let apiBaseUrl = localStorage.getItem(STORAGE_KEYS.apiUrl) || DEFAULT_API_URL;
  let allowDemoMode = localStorage.getItem(STORAGE_KEYS.demoMode) === "true";
  let isApiOnline = false;
  let currentDisplayedScore = 0;

  // --------------------------------------------------------------------------
  // Theme Initialization
  // --------------------------------------------------------------------------
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
  }

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_KEYS.theme, next);
  });

  // --------------------------------------------------------------------------
  // Slider & Input Synchronization
  // --------------------------------------------------------------------------
  function updateSliderTrackFill(slider) {
    const min = parseFloat(slider.min);
    const max = parseFloat(slider.max);
    const val = parseFloat(slider.value);
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    slider.style.background = `linear-gradient(90deg, var(--accent) ${pct}%, var(--bg-control) ${pct}%)`;
  }

  function formatNumber(val, decimals) {
    return decimals > 0 ? Number(val).toFixed(decimals) : String(Math.round(val));
  }

  function bindRangePairs() {
    RANGE_PAIRS.forEach(({ slider, input, display, decimals }) => {
      const sliderEl = document.getElementById(slider);
      const inputEl = document.getElementById(input);
      const displayEl = document.getElementById(display);

      const syncFromSlider = () => {
        const val = parseFloat(sliderEl.value);
        inputEl.value = formatNumber(val, decimals);
        displayEl.textContent = formatNumber(val, decimals);
        updateSliderTrackFill(sliderEl);
        onLiveInputChange();
      };

      const syncFromInput = () => {
        let val = parseFloat(inputEl.value);
        if (Number.isNaN(val)) return;
        const min = parseFloat(inputEl.min);
        const max = parseFloat(inputEl.max);
        val = Math.max(min, Math.min(max, val));

        // Clamp slider visually if input exceeds slider's comfortable range (e.g. age > 60)
        const sMin = parseFloat(sliderEl.min);
        const sMax = parseFloat(sliderEl.max);
        sliderEl.value = Math.max(sMin, Math.min(sMax, val));
        displayEl.textContent = formatNumber(val, decimals);
        updateSliderTrackFill(sliderEl);
        onLiveInputChange();
      };

      sliderEl.addEventListener("input", syncFromSlider);
      inputEl.addEventListener("input", syncFromInput);
      inputEl.addEventListener("blur", () => {
        const raw = parseFloat(inputEl.value);
        if (inputEl.value === "" || Number.isNaN(raw)) {
          syncFromSlider();
          return;
        }
        const min = parseFloat(inputEl.min);
        const max = parseFloat(inputEl.max);
        const clamped = Math.max(min, Math.min(max, raw));
        inputEl.value = formatNumber(clamped, decimals);
        displayEl.textContent = formatNumber(clamped, decimals);
        onLiveInputChange();
      });

      updateSliderTrackFill(sliderEl);
    });

    // Radio & select listeners for live factor updates
    form.querySelectorAll('input[type="radio"], select').forEach((el) => {
      el.addEventListener("change", () => {
        syncStressPillClasses();
        onLiveInputChange();
      });
    });
    syncStressPillClasses();
  }

  function syncStressPillClasses() {
    form.querySelectorAll(".stress-pill").forEach((pill) => {
      const radio = pill.querySelector('input[type="radio"]');
      pill.classList.toggle("is-checked", Boolean(radio && radio.checked));
    });
  }

  function readBoundedNumber(rawVal, fallback, min, max, isInt = false) {
    const parsed = isInt ? parseInt(rawVal, 10) : parseFloat(rawVal);
    if (Number.isNaN(parsed)) return fallback;
    return Math.max(min, Math.min(max, parsed));
  }

  // --------------------------------------------------------------------------
  // Form Data Helpers & Presets
  // --------------------------------------------------------------------------
  function getFormPayload() {
    const fd = new FormData(form);
    return {
      age: readBoundedNumber(fd.get("age"), Number(document.getElementById("ageSlider").value), 10, 100, true),
      gender: fd.get("gender") || DEFAULTS.gender,
      country: fd.get("country") || DEFAULTS.country,
      academic_level: fd.get("academic_level") || DEFAULTS.academic_level,
      most_used_platform: fd.get("most_used_platform") || DEFAULTS.most_used_platform,
      purpose_of_use: fd.get("purpose_of_use") || DEFAULTS.purpose_of_use,
      avg_daily_usage_hours: readBoundedNumber(fd.get("avg_daily_usage_hours"), Number(document.getElementById("usageSlider").value), 0, 24),
      daily_unlocks: readBoundedNumber(fd.get("daily_unlocks"), Number(document.getElementById("unlocksSlider").value), 0, 10000, true),
      study_hours: readBoundedNumber(fd.get("study_hours"), Number(document.getElementById("studySlider").value), 0, 24),
      physical_activity_hours: readBoundedNumber(fd.get("physical_activity_hours"), Number(document.getElementById("activitySlider").value), 0, 24),
      sleep_hours_per_night: readBoundedNumber(fd.get("sleep_hours_per_night"), Number(document.getElementById("sleepSlider").value), 0, 24),
      stress_level: fd.get("stress_level") || DEFAULTS.stress_level,
    };
  }

  function applyValuesToForm(values) {
    // Numeric pairs
    const numMap = {
      age: ["ageSlider", "ageInput", "ageDisplay", 0],
      avg_daily_usage_hours: ["usageSlider", "usageInput", "usageDisplay", 1],
      daily_unlocks: ["unlocksSlider", "unlocksInput", "unlocksDisplay", 0],
      study_hours: ["studySlider", "studyInput", "studyDisplay", 1],
      physical_activity_hours: ["activitySlider", "activityInput", "activityDisplay", 1],
      sleep_hours_per_night: ["sleepSlider", "sleepInput", "sleepDisplay", 1],
    };

    Object.entries(numMap).forEach(([key, [sliderId, inputId, displayId, decimals]]) => {
      const val = values[key];
      const sliderEl = document.getElementById(sliderId);
      const inputEl = document.getElementById(inputId);
      const displayEl = document.getElementById(displayId);

      inputEl.value = formatNumber(val, decimals);
      sliderEl.value = Math.max(parseFloat(sliderEl.min), Math.min(parseFloat(sliderEl.max), val));
      displayEl.textContent = formatNumber(val, decimals);
      updateSliderTrackFill(sliderEl);
    });

    // Radios
    ["gender", "academic_level", "most_used_platform", "purpose_of_use", "stress_level"].forEach((name) => {
      const radio = form.querySelector(`input[name="${name}"][value="${values[name]}"]`);
      if (radio) radio.checked = true;
    });

    // Select
    const countrySelect = document.getElementById("countrySelect");
    if ([...countrySelect.options].some((o) => o.value === values.country)) {
      countrySelect.value = values.country;
    } else {
      countrySelect.value = "Other";
    }

    onLiveInputChange();
    syncStressPillClasses();
  }

  // Preset buttons
  document.querySelectorAll(".preset-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".preset-chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const preset = PRESETS[btn.dataset.preset];
      if (preset) {
        applyValuesToForm(preset);
        if (isApiOnline || allowDemoMode) {
          runPrediction();
        }
      }
    });
  });

  resetBtn.addEventListener("click", () => {
    document.querySelectorAll(".preset-chip").forEach((b) => b.classList.remove("active"));
    applyValuesToForm(DEFAULTS);
  });

  // --------------------------------------------------------------------------
  // Live 24h Breakdown & Factor Signals
  // --------------------------------------------------------------------------
  function update24HourBar(data) {
    const total =
      data.sleep_hours_per_night +
      data.study_hours +
      data.avg_daily_usage_hours +
      data.physical_activity_hours;

    const denom = Math.max(24, total);
    barSleep.style.width = `${(data.sleep_hours_per_night / denom) * 100}%`;
    barStudy.style.width = `${(data.study_hours / denom) * 100}%`;
    barUsage.style.width = `${(data.avg_daily_usage_hours / denom) * 100}%`;
    barActivity.style.width = `${(data.physical_activity_hours / denom) * 100}%`;

    totalHoursText.textContent =
      total > 24
        ? `${total.toFixed(1)} / 24.0 hrs (exceeds 24h)`
        : `${total.toFixed(1)} / 24.0 hrs tracked`;
    totalHoursText.classList.toggle("over-limit", total > 24);
  }

  function renderFactorBreakdown(data) {
    const sleepScore = Math.min(100, Math.max(10, (data.sleep_hours_per_night / 8.5) * 100));
    const screenHealth = Math.min(100, Math.max(10, 100 - ((data.avg_daily_usage_hours - 1.5) / 7) * 85));
    const unlockHealth = Math.min(100, Math.max(10, 100 - ((data.daily_unlocks - 60) / 200) * 85));
    const activityScore = Math.min(100, Math.max(10, (data.physical_activity_hours / 2.5) * 100));
    const stressMap = { Low: 92, Medium: 68, High: 40, "Very High": 18 };
    const stressHealth = stressMap[data.stress_level] ?? 60;

    const factors = [
      {
        name: "Sleep Restorativeness",
        label: `${data.sleep_hours_per_night.toFixed(1)}h / night`,
        pct: sleepScore,
      },
      {
        name: "Screen Time Moderation",
        label: `${data.avg_daily_usage_hours.toFixed(1)}h / day`,
        pct: screenHealth,
      },
      {
        name: "Focus & Unlock Control",
        label: `${data.daily_unlocks} unlocks`,
        pct: unlockHealth,
      },
      {
        name: "Physical Movement",
        label: `${data.physical_activity_hours.toFixed(1)}h / day`,
        pct: activityScore,
      },
      {
        name: "Stress Resilience",
        label: data.stress_level,
        pct: stressHealth,
      },
    ];

    factorListEl.innerHTML = factors
      .map((f) => {
        const color = f.pct >= 70 ? "var(--good)" : f.pct >= 45 ? "var(--warn)" : "var(--risk)";
        return `
          <div class="factor-item">
            <div class="factor-top">
              <span class="factor-name">${f.name}</span>
              <span class="factor-status" style="color:${color}">${f.label}</span>
            </div>
            <div class="factor-bar-bg">
              <div class="factor-bar-fill" style="width:${f.pct.toFixed(0)}%; background-color:${color};"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function onLiveInputChange() {
    const data = getFormPayload();
    update24HourBar(data);
    renderFactorBreakdown(data);
  }

  // --------------------------------------------------------------------------
  // API Health Check & Popover
  // --------------------------------------------------------------------------
  async function probeEndpoint(url) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${url}/health`, { signal: controller.signal });
      clearTimeout(timeoutId);
      return res.ok;
    } catch {
      return false;
    }
  }

  async function checkApiHealth() {
    apiStatusBtn.className = "api-pill status-checking";
    apiStatusText.textContent = "Checking API…";

    if (await probeEndpoint(apiBaseUrl)) {
      isApiOnline = true;
      apiStatusBtn.className = "api-pill status-online";
      apiStatusText.textContent = "Model API Online";
      apiAlertEl.classList.add("hidden");
      return true;
    }

    // Try localhost fallback if user hasn't customized away from 127.0.0.1
    if (apiBaseUrl === "http://127.0.0.1:8000" && (await probeEndpoint("http://localhost:8000"))) {
      apiBaseUrl = "http://localhost:8000";
      isApiOnline = true;
      apiStatusBtn.className = "api-pill status-online";
      apiStatusText.textContent = "Model API Online";
      apiAlertEl.classList.add("hidden");
      return true;
    }

    isApiOnline = false;
    apiStatusBtn.className = "api-pill status-offline";
    apiStatusText.textContent = allowDemoMode ? "Preview Mode" : "API Offline";
    return false;
  }

  apiStatusBtn.addEventListener("click", () => {
    apiUrlInput.value = apiBaseUrl;
    demoModeToggle.checked = allowDemoMode;
    apiPopover.classList.toggle("hidden");
  });

  closeApiPopover.addEventListener("click", () => {
    apiPopover.classList.add("hidden");
  });

  document.addEventListener("click", (e) => {
    if (!apiPopover.classList.contains("hidden") && !apiPopover.contains(e.target) && !apiStatusBtn.contains(e.target)) {
      apiPopover.classList.add("hidden");
    }
  });

  saveApiUrlBtn.addEventListener("click", async () => {
    const cleaned = apiUrlInput.value.trim().replace(/\/+$/, "");
    if (cleaned) {
      apiBaseUrl = cleaned;
      localStorage.setItem(STORAGE_KEYS.apiUrl, apiBaseUrl);
    }
    await checkApiHealth();
  });

  demoModeToggle.addEventListener("change", () => {
    allowDemoMode = demoModeToggle.checked;
    localStorage.setItem(STORAGE_KEYS.demoMode, String(allowDemoMode));
    if (!isApiOnline) {
      apiStatusText.textContent = allowDemoMode ? "Preview Mode" : "API Offline";
    }
    if (allowDemoMode) {
      apiAlertEl.classList.add("hidden");
    }
  });

  enablePreviewBtn.addEventListener("click", () => {
    allowDemoMode = true;
    demoModeToggle.checked = true;
    localStorage.setItem(STORAGE_KEYS.demoMode, "true");
    apiStatusText.textContent = "Preview Mode";
    apiAlertEl.classList.add("hidden");
    runPrediction();
  });

  // --------------------------------------------------------------------------
  // Prediction Request & Fallback Preview Heuristic
  // --------------------------------------------------------------------------
  function computeOfflinePreviewScore(d) {
    // Transparent heuristic estimate used ONLY when user enables Offline Preview Mode
    const stressAdj = { Low: 0.75, Medium: 0.15, High: -0.55, "Very High": -1.15 }[d.stress_level] ?? 0;
    const purposeAdj = d.purpose_of_use === "Education" ? 0.25 : d.purpose_of_use === "Entertainment" ? -0.1 : 0;
    let raw =
      5.4 +
      (d.sleep_hours_per_night - 6.5) * 0.48 +
      (d.physical_activity_hours - 1.5) * 0.35 +
      (d.study_hours - 3.5) * 0.12 -
      (d.avg_daily_usage_hours - 4.0) * 0.28 -
      (d.daily_unlocks - 130) * 0.004 +
      stressAdj +
      purposeAdj;
    raw = Math.max(3.0, Math.min(9.6, raw));
    return Math.round(raw * 100) / 100;
  }

  async function runPrediction() {
    const payload = getFormPayload();

    predictBtn.classList.add("loading");
    predictBtn.disabled = true;
    predictBtnLabel.textContent = "Analyzing Profile…";

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(`${apiBaseUrl}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API ${response.status}: ${errText}`);
      }

      const result = await response.json();
      const score = Number(result.predicted_mental_health_score);

      isApiOnline = true;
      apiStatusBtn.className = "api-pill status-online";
      apiStatusText.textContent = "Model API Online";
      apiAlertEl.classList.add("hidden");

      displayPrediction(score, payload, "live");
      saveToHistory(score, payload, "live");
    } catch (err) {
      isApiOnline = false;
      apiStatusBtn.className = "api-pill status-offline";
      apiStatusText.textContent = allowDemoMode ? "Preview Mode" : "API Offline";

      if (allowDemoMode) {
        const est = computeOfflinePreviewScore(payload);
        apiAlertEl.classList.add("hidden");
        displayPrediction(est, payload, "demo");
        saveToHistory(est, payload, "demo");
      } else {
        apiAlertTitleEl.textContent = "Could not reach FastAPI backend";
        apiAlertMsgEl.innerHTML =
          `Start <code>uvicorn main:app --reload</code> at <code>${escapeHtml(apiBaseUrl)}</code>, or click <strong>API Offline</strong> in the header to enable Offline Preview Mode.`;
        apiAlertEl.classList.remove("hidden");
      }
    } finally {
      predictBtn.classList.remove("loading");
      predictBtn.disabled = false;
      predictBtnLabel.textContent = "Predict Mental Health Score";
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    runPrediction();
  });

  // --------------------------------------------------------------------------
  // Gauge Animation, Tier Styling & Recommendations
  // --------------------------------------------------------------------------
  function getTierMetadata(score) {
    if (score >= 8.0) {
      return {
        label: "Thriving Wellbeing",
        cls: "tier-thriving",
        start: "#10b981",
        end: "#0f766e",
        halo: "rgba(16, 185, 129, 0.22)",
        summary: "Strong restorative habits, healthy sleep, and balanced screen engagement support high mental resilience.",
      };
    }
    if (score >= 6.5) {
      return {
        label: "Balanced & Steady",
        cls: "tier-good",
        start: "#14b8a6",
        end: "#0284c7",
        halo: "rgba(20, 184, 166, 0.2)",
        summary: "Overall positive wellbeing with mild opportunities to optimize digital focus or recovery time.",
      };
    }
    if (score >= 5.0) {
      return {
        label: "Moderate Strain",
        cls: "tier-moderate",
        start: "#f59e0b",
        end: "#d97706",
        halo: "rgba(245, 158, 11, 0.2)",
        summary: "Noticeable lifestyle friction—elevated screen exposure, unlocks, or stress may be weighing on wellbeing.",
      };
    }
    return {
      label: "Needs Attention",
      cls: "tier-risk",
      start: "#fb7185",
      end: "#e11d48",
      halo: "rgba(225, 29, 72, 0.2)",
      summary: "High digital fatigue and recovery deficit detected. Small improvements in sleep and screen limits can make a major difference.",
    };
  }

  function animateScoreValue(from, to, duration = 750) {
    const startTime = performance.now();
    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const val = from + (to - from) * eased;
      scoreValueEl.textContent = val.toFixed(2);
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        currentDisplayedScore = to;
      }
    };
    requestAnimationFrame(tick);
  }

  function displayPrediction(score, payload, mode) {
    const clamped = Math.max(0, Math.min(10, score));
    const offset = CIRCUMFERENCE * (1 - clamped / 10);
    const tier = getTierMetadata(clamped);

    document.documentElement.style.setProperty("--gauge-start", tier.start);
    document.documentElement.style.setProperty("--gauge-end", tier.end);
    document.documentElement.style.setProperty("--halo-color", tier.halo);
    if (gaugeStopStart) gaugeStopStart.setAttribute("stop-color", tier.start);
    if (gaugeStopEnd) gaugeStopEnd.setAttribute("stop-color", tier.end);

    gaugeProgress.style.strokeDashoffset = offset.toFixed(2);
    animateScoreValue(currentDisplayedScore, clamped);

    tierBadgeEl.textContent = tier.label;
    tierBadgeEl.className = `tier-badge ${tier.cls}`;
    resultSummaryEl.textContent = tier.summary;

    if (mode === "live") {
      sourceBadgeEl.textContent = "Live ML Model";
      sourceBadgeEl.className = "source-badge badge-live";
    } else {
      sourceBadgeEl.textContent = "Offline Preview";
      sourceBadgeEl.className = "source-badge badge-demo";
    }

    renderInsights(payload);
  }

  function renderInsights(d) {
    const tips = [];

    if (d.sleep_hours_per_night < 7.0) {
      tips.push({
        type: "risk",
        text: `Sleep is at ${d.sleep_hours_per_night.toFixed(1)} hrs/night. Aiming for 7.5–8.5 hours strongly correlates with higher student mental health scores.`,
      });
    } else {
      tips.push({
        type: "good",
        text: `Great sleep consistency (${d.sleep_hours_per_night.toFixed(1)} hrs/night), giving your mind strong overnight recovery.`,
      });
    }

    if (d.avg_daily_usage_hours > 5.0) {
      tips.push({
        type: "warn",
        text: `${d.avg_daily_usage_hours.toFixed(1)} hrs of daily social media on ${d.most_used_platform} increases cognitive fatigue. Try trimming 1–1.5 hrs via app timers.`,
      });
    }

    if (d.daily_unlocks > 170) {
      tips.push({
        type: "warn",
        text: `${d.daily_unlocks} daily unlocks signals frequent attention fragmentation. Batching notifications can reduce micro-stress.`,
      });
    }

    if (d.physical_activity_hours < 1.0) {
      tips.push({
        type: "risk",
        text: `Physical activity is low (${d.physical_activity_hours.toFixed(1)} hrs/day). Adding even a 30–45 min brisk walk helps buffer academic stress.`,
      });
    } else if (d.physical_activity_hours >= 1.5) {
      tips.push({
        type: "good",
        text: `${d.physical_activity_hours.toFixed(1)} hrs of daily movement provides an effective buffer against daily stress.`,
      });
    }

    if (d.stress_level === "High" || d.stress_level === "Very High") {
      tips.push({
        type: "risk",
        text: `Stress level is marked "${d.stress_level}". Pair focused study blocks with device-free wind-down time 45 minutes before bed.`,
      });
    }

    insightsListEl.innerHTML = tips
      .slice(0, 4)
      .map(
        (tip, i) => `
        <li class="insight-item ${tip.type}" style="animation-delay:${i * 70}ms">
          <span class="insight-dot"></span>
          <span>${escapeHtml(tip.text)}</span>
        </li>`
      )
      .join("");
  }

  // --------------------------------------------------------------------------
  // Comparison History
  // --------------------------------------------------------------------------
  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.history) || "[]");
    } catch {
      return [];
    }
  }

  function saveToHistory(score, payload, mode) {
    const items = loadHistory();
    items.unshift({
      id: Date.now(),
      score,
      mode,
      payload,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
    const trimmed = items.slice(0, 5);
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(trimmed));
    renderHistory(trimmed);
  }

  function renderHistory(items = loadHistory()) {
    if (!items.length) {
      historyListEl.innerHTML =
        '<p class="empty-history">No predictions logged yet. Run a prediction to compare habit scenarios.</p>';
      return;
    }

    historyListEl.innerHTML = items
      .map(
        (item, idx) => `
        <div class="history-item" data-history-index="${idx}" title="Click to reload these inputs">
          <div class="history-meta">
            <strong>${escapeHtml(item.payload.most_used_platform)} • ${item.payload.avg_daily_usage_hours.toFixed(1)}h screen • ${item.payload.sleep_hours_per_night.toFixed(1)}h sleep</strong>
            <span>${escapeHtml(item.payload.stress_level)} stress • ${item.mode === "live" ? "Model" : "Preview"} • ${escapeHtml(item.time)}</span>
          </div>
          <span class="history-score">${Number(item.score).toFixed(2)}</span>
        </div>`
      )
      .join("");

    historyListEl.querySelectorAll(".history-item").forEach((el) => {
      el.addEventListener("click", () => {
        const idx = parseInt(el.dataset.historyIndex, 10);
        const entry = items[idx];
        if (entry) {
          applyValuesToForm(entry.payload);
          displayPrediction(entry.score, entry.payload, entry.mode);
        }
      });
    });
  }

  clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEYS.history);
    renderHistory([]);
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // --------------------------------------------------------------------------
  // Boot
  // --------------------------------------------------------------------------
  initTheme();
  bindRangePairs();
  onLiveInputChange();
  renderHistory();
  checkApiHealth();
})();
