%% ================================================================
%  GSM NETWORK PERFORMANCE ANALYSIS — MATLAB SCRIPT
%  Project : GSM Network Performance Dashboard Using Real
%            Mobile Data and MATLAB Analysis
%  Course  : Mathematical Theory of Communication (MTC)
%  Author  : [Your Name]
%  Date    : 2026-03-31
%  Tools   : MATLAB (core functions only — no toolboxes required)
%  Dataset : 18 manual observations using two mobile phones
%% ================================================================

clc; clear; close all;

%% ================================================================
%  SECTION 1 : DATASET DEFINITION
%  Each variable contains 18 values — one per observation.
%  Collected manually using two mobile phones (no hardware module).
%% ================================================================

% Reading index (1 to 18)
readings = 1:18;

% RSSI values in dBm (negative; closer to 0 = stronger signal)
rssi = [-55, -58, -63, -70, -72, -68, -75, -80, -87, -92, ...
        -95, -88, -65, -60, -67, -57, -78, -53];

% Call outcome: 1 = connected, 0 = dropped / failed
call_success = [1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 1];

% SMS delivery delay in seconds (approximate, from delivery report)
sms_delay = [1, 1, 2, 2, 3, 2, 4, 5, 7, 8, 8, 6, 2, 1, 2, 1, 5, 1];

% Location labels (for display and reference)
locations = {
    'Open Ground', 'Rooftop', 'Near Window', 'Classroom Ctr', ...
    'Library', 'Corridor', 'Ground Floor', 'Basement Stairs', ...
    'Basement Ctr', 'Underground Parking', 'Elevator', 'Server Room', ...
    'Cafeteria', 'Parking Lot', 'Near Wall', 'Top Floor', ...
    'Meeting Room', 'Campus Gate'
};

% Signal quality label per reading
quality_labels = {'Strong','Strong','Strong','Medium','Medium','Medium', ...
                  'Medium','Weak','Weak','Weak','Weak','Weak', ...
                  'Medium','Strong','Medium','Strong','Weak','Strong'};

% Total number of readings
N = length(rssi);

fprintf('============================================================\n');
fprintf('   GSM NETWORK PERFORMANCE ANALYSIS — MTC PROJECT\n');
fprintf('   Total Observations : %d\n', N);
fprintf('   Tools: MATLAB, HTML, CSS, JavaScript, Chart.js\n');
fprintf('   Data: Two Mobile Phones (no hardware module)\n');
fprintf('============================================================\n\n');

%% ================================================================
%  SECTION 2 : PROBABILITY ANALYSIS
%  MTC Concept: Probability of a Random Event
%  Random Experiment: Making a call — outcome is Connected or Dropped
%% ================================================================

% 2.1 Overall probability of call drop and success
n_drops   = sum(call_success == 0);   % count of dropped calls
n_success = sum(call_success == 1);   % count of connected calls
P_drop    = n_drops   / N;            % P(Drop)
P_success = n_success / N;            % P(Success)

fprintf('--- Probability Analysis ---\n');
fprintf('Total Calls Attempted  : %d\n', N);
fprintf('Calls Dropped / Failed : %d\n', n_drops);
fprintf('Calls Connected        : %d\n', n_success);
fprintf('P(Call Drop)           : %.4f  (%.2f%%)\n', P_drop,    P_drop*100);
fprintf('P(Call Success)        : %.4f  (%.2f%%)\n', P_success, P_success*100);

%% ================================================================
%  SECTION 3 : CONDITIONAL PROBABILITY
%  MTC Concept: P(A | B) = n(A ∩ B) / n(B)
%  This shows the dependency between signal quality and call outcome.
%  Note: This is conditional probability, not a direct application
%  of Bayes' theorem (which reverses the conditioning).
%% ================================================================

% 3.1 P(Drop | Weak Signal) — Weak defined as RSSI < -78 dBm
weak_idx    = rssi < -78;
weak_drops  = sum(call_success(weak_idx) == 0);
n_weak      = sum(weak_idx);
P_drop_weak = weak_drops / n_weak;

% 3.2 P(Drop | Strong Signal) — Strong defined as RSSI >= -65 dBm
strong_idx    = rssi >= -65;
strong_drops  = sum(call_success(strong_idx) == 0);
n_strong      = sum(strong_idx);
P_drop_strong = strong_drops / n_strong;

fprintf('\n--- Conditional Probability ---\n');
fprintf('Definition: P(Drop | Condition) = n(Drop AND Condition) / n(Condition)\n');
fprintf('Weak Signal   (RSSI < -78 dBm) : %d readings\n', n_weak);
fprintf('P(Drop | Weak Signal)           : %.4f  (%.2f%%)\n', P_drop_weak,   P_drop_weak*100);
fprintf('Strong Signal (RSSI >= -65 dBm): %d readings\n', n_strong);
fprintf('P(Drop | Strong Signal)         : %.4f  (%.2f%%)\n', P_drop_strong, P_drop_strong*100);
fprintf('\nInterpretation: Signal quality strongly influences call outcome.\n');
fprintf('Call drop probability is much higher when the RSSI is below -78 dBm.\n');

%% ================================================================
%  SECTION 4 : STATISTICAL ANALYSIS OF RSSI
%  MTC Concepts: Mean, Variance, Standard Deviation
%  These are fundamental descriptors of any random variable.
%% ================================================================

mean_rssi   = mean(rssi);
var_rssi    = var(rssi, 1);    % population variance (divide by N)
std_rssi    = std(rssi, 1);    % population std dev  (divide by N)
median_rssi = median(rssi);
range_rssi  = max(rssi) - min(rssi);

fprintf('\n--- RSSI Statistical Summary ---\n');
fprintf('Mean RSSI    : %.2f dBm\n', mean_rssi);
fprintf('Variance (σ²): %.2f dBm²\n', var_rssi);
fprintf('Std Dev  (σ) : %.2f dBm\n', std_rssi);
fprintf('Median RSSI  : %.2f dBm\n', median_rssi);
fprintf('Min RSSI     : %.2f dBm\n', min(rssi));
fprintf('Max RSSI     : %.2f dBm\n', max(rssi));
fprintf('Range        : %.2f dBm\n', range_rssi);

% Statistical summary for SMS delay
mean_delay = mean(sms_delay);
var_delay  = var(sms_delay, 1);
std_delay  = std(sms_delay, 1);

fprintf('\n--- SMS Delay Statistical Summary ---\n');
fprintf('Mean Delay   : %.2f seconds\n', mean_delay);
fprintf('Variance     : %.2f s²\n', var_delay);
fprintf('Std Dev      : %.2f seconds\n', std_delay);

%% ================================================================
%  SECTION 5 : LINEAR REGRESSION
%  MTC Concept: Modeling relationship between two random variables
%  Model: SMS Delay = slope * RSSI + intercept
%  Method: Least Squares (MATLAB polyfit, degree 1)
%  Correlation: Pearson r — measures strength of linear relationship
%% ================================================================

% Fit a degree-1 polynomial (line) to the data
p         = polyfit(rssi, sms_delay, 1);   % p(1)=slope, p(2)=intercept
slope_val = p(1);
intercept = p(2);

% Generate fitted line values for plotting
rssi_fit  = linspace(min(rssi), max(rssi), 100);
delay_fit = polyval(p, rssi_fit);

fprintf('\n--- Linear Regression: SMS Delay = f(RSSI) ---\n');
fprintf('Equation : Delay = %.4f * RSSI + (%.4f)\n', slope_val, intercept);
fprintf('Slope    : %.4f  (delay increases as RSSI decreases)\n', slope_val);
fprintf('Intercept: %.4f\n', intercept);

% Pearson correlation coefficient
r_mat = corrcoef(rssi, sms_delay);    % returns 2×2 correlation matrix
r_val = r_mat(1, 2);
fprintf('Correlation (r): %.4f\n', r_val);
fprintf('Interpretation : r ≈ -1 means strong negative linear relationship.\n');
fprintf('                 As signal weakens (RSSI↓), delay increases (Delay↑).\n');

%% ================================================================
%  SECTION 6 : FIGURES / PLOTS
%% ================================================================

% ─── FIGURE 1: RSSI Over Readings (Line Chart) ────────────────
figure('Name','Fig 1 - RSSI Over Readings','Color','w','Position',[50 450 700 380]);
plot(readings, rssi, '-o', 'LineWidth', 2, 'MarkerSize', 7, ...
     'Color', [0.2 0.5 0.9], 'MarkerFaceColor', [0.2 0.5 0.9]);
hold on;
yline(-65, '--r', 'Strong/Medium Boundary (-65 dBm)', ...
      'LabelHorizontalAlignment', 'left', 'FontSize', 9);
yline(-78, '--m', 'Medium/Weak Boundary (-78 dBm)', ...
      'LabelHorizontalAlignment', 'left', 'FontSize', 9);
xlabel('Reading Number');  ylabel('RSSI (dBm)');
title('RSSI Signal Strength Across 18 Readings');
grid on;  xlim([1 N]);  ylim([-105 -45]);
legend('RSSI', 'Strong/Medium Boundary', 'Medium/Weak Boundary', ...
       'Location', 'southwest');
hold off;

% ─── FIGURE 2: RSSI Histogram ─────────────────────────────────
figure('Name','Fig 2 - RSSI Histogram','Color','w','Position',[760 450 600 380]);
histogram(rssi, 8, 'FaceColor', [0.3 0.7 0.5], 'EdgeColor', 'w', 'FaceAlpha', 0.85);
xlabel('RSSI (dBm)');  ylabel('Frequency');
title('Histogram of RSSI Values');
grid on;
xline(mean_rssi, '--k', sprintf('Mean = %.1f dBm', mean_rssi), ...
      'LabelVerticalAlignment', 'bottom', 'FontSize', 9);

% ─── FIGURE 3: Call Success vs Failure (Bar Chart) ────────────
figure('Name','Fig 3 - Call Success vs Failure','Color','w','Position',[50 30 500 360]);
bar_vals   = [n_success, n_drops];
bar_colors = [0.2 0.75 0.4; 0.9 0.3 0.3];
b = bar(categorical({'Connected', 'Dropped'}), bar_vals, 0.5);
b.FaceColor = 'flat';
b.CData     = bar_colors;
ylabel('Count');  title('Call Success vs Call Failure Count');
grid on;  ylim([0, max(bar_vals) + 3]);
text(1, n_success + 0.3, sprintf('%d  (%.0f%%)', n_success, P_success*100), ...
     'HorizontalAlignment', 'center', 'FontWeight', 'bold');
text(2, n_drops   + 0.3, sprintf('%d  (%.0f%%)', n_drops,   P_drop*100), ...
     'HorizontalAlignment', 'center', 'FontWeight', 'bold');

% ─── FIGURE 4: Scatter Plot — RSSI vs SMS Delay ───────────────
figure('Name','Fig 4 - RSSI vs SMS Delay','Color','w','Position',[560 30 700 380]);
color_map = containers.Map( ...
    {'Strong', 'Medium', 'Weak'}, ...
    {[0.2 0.75 0.4], [0.95 0.75 0.2], [0.9 0.3 0.3]} ...
);
hold on;
% Plot each point with its quality colour
for i = 1:N
    c = color_map(quality_labels{i});
    scatter(rssi(i), sms_delay(i), 80, c, 'filled', ...
            'MarkerEdgeColor', 'w', 'LineWidth', 0.5);
end
% Overlay regression line
plot(rssi_fit, delay_fit, '--k', 'LineWidth', 1.5, 'DisplayName', 'Regression Line');
hold off;
xlabel('RSSI (dBm)');  ylabel('SMS Delay (seconds)');
title(sprintf('Scatter: RSSI vs SMS Delay  |  Delay = %.4f·RSSI + (%.4f)', ...
              slope_val, intercept));
grid on;
legend({'Strong', 'Medium', 'Weak', 'Regression Line'}, 'Location', 'northeast');

% ─── FIGURE 5: Normalized Histogram + Normal PDF Overlay ──────
figure('Name','Fig 5 - RSSI Probability Density','Color','w','Position',[50 30 600 360]);
x_pdf    = linspace(min(rssi) - 10, max(rssi) + 10, 300);
pdf_vals = normpdf(x_pdf, mean_rssi, std_rssi);
histogram(rssi, 8, 'Normalization', 'pdf', ...
          'FaceColor', [0.4 0.6 0.9], 'EdgeColor', 'w', 'FaceAlpha', 0.7);
hold on;
plot(x_pdf, pdf_vals, '-r', 'LineWidth', 2.5);
hold off;
xlabel('RSSI (dBm)');  ylabel('Probability Density');
title(sprintf('RSSI Probability Density (\\mu=%.1f dBm, \\sigma=%.1f dBm)', ...
              mean_rssi, std_rssi));
legend({'Observed Data (Normalized Histogram)', 'Fitted Normal PDF'}, ...
       'Location', 'northwest');
grid on;

% ─── FIGURE 6: Conceptual GSM Carrier Signal ──────────────────
%  MTC Concept: Signal Modeling — s(t) = A·cos(2π·f_c·t)
%  This is a conceptual visualization. RSSI relates to the received
%  power of such a carrier signal after propagation.
figure('Name','Fig 6 - Conceptual GSM Carrier','Color','w','Position',[400 200 700 320]);
A   = 1;           % Normalized amplitude
f_c = 900e6;       % GSM 900 MHz carrier frequency (Hz)
phi = 0;           % Initial phase (radians)
t   = 0:1e-10:5e-9;              % Short time window (5 ns)
s_t = A * cos(2 * pi * f_c * t + phi);
plot(t * 1e9, s_t, 'Color', [0.2 0.5 0.9], 'LineWidth', 1.5);
xlabel('Time (nanoseconds)');  ylabel('Amplitude (normalized)');
title('Conceptual GSM Carrier Signal: s(t) = A·cos(2\pif_c·t)');
grid on;

%% ================================================================
%  SECTION 7 : FINAL SUMMARY (printed in command window)
%% ================================================================

fprintf('\n============================================================\n');
fprintf('   FINAL RESULTS SUMMARY\n');
fprintf('============================================================\n');
fprintf('%-38s %s\n', 'Metric', 'Value');
fprintf('%-38s %s\n', repmat('-', 1, 38), repmat('-', 1, 22));
fprintf('%-38s %.2f dBm\n',    'Mean RSSI',               mean_rssi);
fprintf('%-38s %.2f dBm²\n',   'Variance of RSSI (σ²)',   var_rssi);
fprintf('%-38s %.2f dBm\n',    'Std Dev of RSSI (σ)',      std_rssi);
fprintf('%-38s %.2f s\n',      'Mean SMS Delay',           mean_delay);
fprintf('%-38s %.2f s²\n',     'Variance of SMS Delay',    var_delay);
fprintf('%-38s %.2f%%\n',      'P(Call Drop)',              P_drop*100);
fprintf('%-38s %.2f%%\n',      'P(Drop | Weak Signal)',     P_drop_weak*100);
fprintf('%-38s %.2f%%\n',      'P(Drop | Strong Signal)',   P_drop_strong*100);
fprintf('%-38s %.4f·RSSI + (%.4f)\n', 'Regression Equation', slope_val, intercept);
fprintf('%-38s %.4f\n',        'Correlation Coefficient (r)', r_val);
fprintf('============================================================\n');
fprintf('All %d figures have been generated. Analysis complete.\n', 6);
