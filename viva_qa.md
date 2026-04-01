# Viva Questions & Answers
## GSM Network Performance Dashboard Using Real Mobile Data and MATLAB Analysis
### MTC Mini Project

---

## 🔹 Section 1: Project Basics

**Q1. What is this project about in one sentence?**
> This project collects real GSM signal strength observations using two mobile phones, performs statistical and probability analysis in MATLAB, and displays the results in an interactive web dashboard built with HTML, CSS, JavaScript, and Chart.js — without requiring any dedicated hardware.

**Q2. Why did you choose this project?**
> GSM signal quality directly affects daily communication. This project makes it possible to study real network behavior using only mobile phones — making it hardware-free, practical, and affordable. It also covers key MTC concepts such as probability analysis, random variables, mean and variance, and signal modeling.

**Q3. What hardware was used?**
> Only two standard mobile phones with active SIM cards. No SIM800, SIM900, Arduino, ESP32, or any RF module was used.

**Q4. How did you collect the data?**
> We moved to 18 different locations (indoor and outdoor). At each location, we recorded the RSSI from Phone A's settings (or a network app), made a call from Phone A to Phone B noting success (1) or failure (0), sent an SMS noting the approximate delivery delay in seconds, and classified the signal as Strong, Medium, or Weak.

**Q5. What does RSSI stand for and what does it mean?**
> RSSI stands for Received Signal Strength Indicator. It measures how strong the radio signal received from the nearest base station (BTS) is, expressed in dBm (decibels relative to 1 milliwatt). Values closer to 0 indicate a stronger signal; −95 dBm is very weak. Typical ranges: −50 to −65 dBm (excellent), −65 to −78 dBm (medium), below −78 dBm (weak).

---

## 🔹 Section 2: Probability Concepts (MTC)

**Q6. What is the sample space for the call experiment?**
> The sample space is S = {Connected, Dropped} — two possible outcomes for each call attempt.

**Q7. How did you calculate the probability of call drop?**
> P(Drop) = Number of dropped calls / Total calls = 6 / 18 = 0.3333 ≈ 33.33%.  
> This is the basic definition of empirical probability using observed frequencies.

**Q8. What is conditional probability? How is it applied here?**
> Conditional probability P(A | B) = P(A ∩ B) / P(B).  
> In this project:  
> — P(Drop | Weak Signal) = n(drops in weak-signal readings) / n(weak-signal readings) = 6/6 = 100%  
> — P(Drop | Strong Signal) = n(drops in strong readings) / n(strong readings) = 0/6 = 0%  
> This demonstrates the dependency between signal quality and call outcome.

**Q9. Does your project use Bayes' theorem?**
> The project computes conditional probabilities using the direct ratio formula P(A|B) = n(A∩B) / n(B). Bayes' theorem is a related result that reverses conditional probability [P(B|A) → P(A|B)], but we do not apply Bayes' theorem directly in this analysis. We simply use conditional probability to show how call drop depends on signal strength category.

**Q10. What is the mean RSSI and why is it important?**
> Mean RSSI = Σ(RSSI_i) / N ≈ −72.78 dBm. It gives the average signal strength across all 18 locations. Being in the Medium range, it shows the test environment had a mix of indoor and outdoor signal coverage.

**Q11. What is variance and what does a high variance mean for RSSI?**
> Variance σ² = Σ(RSSI_i − μ)² / N ≈ 179 dBm². High variance means the signal strength varied greatly across locations — from −53 dBm (strong outdoor) to −95 dBm (basement), indicating significant location-dependent variation.

**Q12. What is a random variable in this context?**
> RSSI is a continuous random variable that maps each measurement location to a real-valued signal strength in dBm. SMS delay is also a continuous (or discrete-approximated) random variable. Call outcome (0 or 1) is a discrete random variable (Bernoulli type).

**Q13. What distribution did you fit to RSSI?**
> We approximated RSSI with a Normal (Gaussian) distribution using the observed mean (μ ≈ −72.78 dBm) and standard deviation (σ ≈ 13.38 dBm). In MATLAB, we overlaid a `normpdf` curve onto the normalized histogram. In practice, RSSI in real environments can follow a log-normal or Gaussian distribution due to multiple independent fading effects combining (a consequence of the Central Limit Theorem).

---

## 🔹 Section 3: Linear Regression

**Q14. What is linear regression? How is it used in this project?**
> Linear regression finds the best-fit line (Delay = m·RSSI + c) that minimizes the sum of squared differences between observed and predicted delay values (Least Squares method). In this project, it models SMS delivery delay as a linear function of RSSI, allowing delay prediction from signal strength.

**Q15. What does the regression slope tell you?**
> The slope is approximately −0.14. Since RSSI values are negative (e.g., −55 to −95 dBm), a negative slope means: as RSSI decreases (signal weakens), delay increases. More precisely, for each 1 dBm drop in RSSI, SMS delay increases by about 0.14 seconds.

**Q16. What is the correlation coefficient and what did you get?**
> The Pearson correlation coefficient r measures the strength and direction of the linear relationship between two variables.  
> r = Cov(X,Y) / (σX · σY)  
> In this project, r ≈ −0.96, indicating a very strong negative correlation: as signal strength decreases, SMS delay increases significantly. A value close to −1 means an excellent linear fit.

**Q17. Why is regression useful for telecom?**
> It allows network quality to be predicted from a measurable signal parameter (RSSI) without directly testing every outcome. Network engineers use such models for coverage planning and quality-of-service prediction.

---

## 🔹 Section 4: Signal Modeling

**Q18. How is a GSM signal mathematically represented?**
> A GSM carrier is conceptually modeled as a sinusoidal wave:  
> s(t) = A · cos(2π · f_c · t + φ)  
> where A is amplitude, f_c is the carrier frequency (900 MHz or 1800 MHz for GSM), and φ is the initial phase. RSSI represents the received power of this wave after propagation losses — it is an indirect measure of the signal's amplitude after it travels through the air and obstacles.

**Q19. What causes RSSI to decrease indoors or in basements?**
> Several factors:
> - **Path loss**: Signal power decreases with distance from the base station
> - **Wall attenuation**: Concrete walls absorb and reflect radio waves
> - **Shadow fading**: Large objects block the signal path
> - **Multipath fading**: Reflections from walls interfere with each other  
> These effects are modeled mathematically by the log-distance path loss model.

**Q20. What is a feature vector in this project?**
> Each observation can be represented as a vector in 3D space: [RSSI, SMS Delay, Call Outcome]. Each reading is a point in this feature space. Linear regression finds the relationship (best-fit line) between two of these dimensions (RSSI and delay).

---

## 🔹 Section 5: Web Dashboard

**Q21. What technologies were used for the dashboard?**
> - **HTML5** — page structure and semantic layout  
> - **Vanilla CSS** — dark glassmorphism styling, responsive design  
> - **JavaScript (ES6+)** — data loading, statistics computation, chart rendering  
> - **Chart.js 4.4.3** — four interactive charts (line, bar, scatter, histogram)  
> - **Google Fonts** — Inter and JetBrains Mono typefaces

**Q22. Can you explain the charts in the dashboard?**
> 1. **RSSI Line Chart** — Signal strength trend across 18 readings, colored by quality
> 2. **Call Success Bar Chart** — Connected vs Dropped count with probability badges
> 3. **Scatter + Regression** — RSSI vs SMS Delay scatter plot with regression line and equation
> 4. **RSSI Histogram** — Frequency distribution showing how many readings fall in each RSSI range

**Q23. Can the dashboard work offline without a server?**
> Yes. `script.js` contains an embedded `FALLBACK_DATA` array that is identical to `gsm_data.json`. When the page is opened directly as a file (without a local server), the `fetch()` call fails silently and the dashboard automatically uses the fallback data. All charts, statistics, and the table render correctly in both cases.

**Q24. How does the JSON data loading work?**
> The JavaScript file uses `fetch('./data/gsm_data.json')` to attempt loading the data from the JSON file. If the server is running (e.g., via Python's `http.server` or VS Code Live Server), the JSON is loaded successfully. If not (file:// protocol), the fetch throws an error and the `.catch()` block activates the embedded fallback data.

---

## 🔹 Section 6: Limitations and Future Improvements

**Q25. What are the limitations of this project?**
> - Dataset is small (18 readings); larger datasets improve statistical reliability
> - RSSI values read manually from settings are approximate; dedicated apps give finer precision
> - The project does not account for time-varying channels, Doppler effects, or network congestion
> - SMS delay estimation was manual (approximate, not millisecond-precise)
> - The Normal distribution fitted to RSSI is an approximation for demonstration purposes

**Q26. How could this project be extended?**
> - Automate RSSI logging using a network monitoring app at fixed time intervals
> - Add GPS coordinates and visualize signal on a map using Leaflet.js
> - Collect data from multiple operators and compare network quality
> - Apply machine learning (decision tree, SVM, KNN) to classify signal quality automatically
> - Model Rayleigh or Ricean fading for more accurate statistical signal modeling
> - Build a real-time dashboard that streams live RSSI data via a mobile companion app

**Q27. What is the difference between GSM and LTE/5G from a communication theory perspective?**
> GSM uses TDMA (Time Division Multiple Access) with 200 kHz channel bandwidth. LTE uses OFDMA (Orthogonal Frequency Division Multiple Access) with much wider channels (up to 20 MHz). From an information theory perspective, Shannon's channel capacity formula C = B · log₂(1 + SNR) shows that higher bandwidth (B) and better SNR in LTE/5G result in significantly higher data rates than GSM.

---

## 🔹 Section 7: MTC Concepts Summary Table

| MTC Concept | Application in Project |
|-------------|------------------------|
| Random Experiment | Each call attempt: outcome is Success or Drop |
| Sample Space | S = {Connected, Dropped} |
| Probability | P(Drop) = 6/18 = 33.33% |
| Conditional Probability | P(Drop \| Weak) = 6/6 = 100% |
| Random Variable | RSSI (continuous), SMS Delay, Call Outcome |
| Mean (Expected Value) | Mean RSSI ≈ −72.78 dBm |
| Variance | Var(RSSI) ≈ 179 dBm² |
| Probability Density | RSSI approximated by Normal PDF |
| Linear Regression | Delay = f(RSSI), r ≈ −0.96 |
| Signal Model | s(t) = A·cos(2πf_c·t) (conceptual GSM carrier) |
| Vector Representation | Each reading as [RSSI, Delay, Call] ∈ ℝ³ |
| Distribution Analysis | Normal/Gaussian fit to RSSI histogram |
