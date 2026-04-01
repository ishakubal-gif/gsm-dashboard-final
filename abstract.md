# Abstract

## GSM Network Performance Dashboard Using Real Mobile Data and MATLAB Analysis

**Project Category**: Mathematical Theory of Communication (MTC) Mini Project  
**Tools**: Two Mobile Phones, MATLAB, HTML, CSS, JavaScript, Chart.js  
**No Dedicated Hardware Module Required**

---

### Abstract

This project presents a practical study of GSM (Global System for Mobile Communication) network performance using real-world observations collected without any dedicated RF hardware or GSM module. Two standard mobile phones with active SIM cards were used to collect 18 signal strength readings across a variety of indoor and outdoor environments, including open grounds, rooftops, classrooms, corridors, basements, elevators, server rooms, and parking areas.

The dataset includes RSSI (Received Signal Strength Indicator) values ranging from −53 dBm (strong outdoor signal) to −95 dBm (weak basement signal), along with call success or failure outcomes and SMS delivery delay measurements. Signal quality was classified into three categories: Strong (RSSI ≥ −65 dBm), Medium (−65 to −78 dBm), and Weak (< −78 dBm).

A complete mathematical analysis was performed using MATLAB, covering:
- Probability of call drop: P(Drop) = 6/18 = 33.33%
- Conditional probability of call drop given weak signal: P(Drop | Weak) = 100% (all weak-signal readings resulted in dropped calls)
- Mean and variance of RSSI: μ ≈ −72.78 dBm, σ² ≈ 179 dBm²
- Histogram and approximate Normal PDF of RSSI using observed mean and standard deviation
- Linear regression modeling of SMS delay as a function of RSSI, yielding a strong negative correlation (r ≈ −0.96)
- Conceptual GSM carrier signal model: s(t) = A · cos(2π · f_c · t)

The results confirm that call drop probability increases significantly with signal degradation, and SMS delivery delay is closely predictable from RSSI values using a linear model. These findings demonstrate conditional probability and the dependency between signal quality and call outcome. The analysis is mapped to core MTC concepts including probability of random events, mean and variance of random variables, probability density analysis, signal modeling, vector representation, and linear regression.

An interactive web dashboard was developed using HTML, CSS, JavaScript, and Chart.js to visualize all computed results including KPI summary cards, RSSI trend charts, call success bar charts, scatter plots with regression lines, a frequency histogram, and a filterable observation table. The dashboard supports loading data from `gsm_data.json` when served via a local HTTP server, and automatically falls back to embedded data when opened directly in a browser — requiring no setup in either case.

This project serves as a self-contained, hardware-free demonstration of how mathematical and statistical tools from MTC can be applied to real-world mobile network data to analyze signal quality and predict network behavior.

---

**Keywords**: GSM, RSSI, Signal Strength, Call Drop Probability, SMS Delay, Conditional Probability, Linear Regression, Mean, Variance, Normal Distribution, MATLAB, Chart.js, MTC
