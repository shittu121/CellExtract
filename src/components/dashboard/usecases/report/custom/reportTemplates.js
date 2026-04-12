/**
 * reportTemplates.js
 * Pre-built report templates.
 * Each template is an array of blocks compatible with ReportEditor.
 * type:'text' blocks contain pre-filled HTML (editable placeholders in [brackets]).
 * type:'data-placeholder' blocks are visual cues that the user should insert a data table there.
 */

/**
 * A lightweight block that renders as a dashed "Insert data here" zone.
 * ReportEditor treats it the same as a text block but with a special flag.
 */
const dataHint = (hint) => ({
    type: 'text',
    html: `<p style="border:1.5px dashed #d1d5db;border-radius:4px;padding:8px 12px;color:#9ca3af;font-style:italic;font-size:10pt;text-align:center;margin:6pt 0">⊕ ${hint}</p>`,
});

// ─────────────────────────────────────────────────────────────────────────────
// Staff Health / Screening Report  (matches the Alimosho LG template)
// ─────────────────────────────────────────────────────────────────────────────

const STAFF_HEALTH_REPORT = [
    {
        type: 'text',
        html: `<h1 style="text-align:center;font-size:22pt;margin:0 0 2pt">[ORGANISATION NAME]</h1>
<p style="text-align:center;font-style:italic;margin:0 0 6pt">[Department / Unit Name]</p>
<hr style="border:none;border-top:2px solid #000;margin:4pt 0 2pt">
<p style="text-align:center;font-size:9pt;letter-spacing:1pt;margin:0 0 8pt">MEMORANDUM</p>
<hr style="border:none;border-top:1px solid #000;margin:0 0 10pt">`,
    },
    {
        type: 'text',
        html: `<p style="margin:2pt 0"><strong>From:</strong> [Sender Department / Unit]
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong>To:</strong> [Recipient Title]</p>
<p style="margin:2pt 0"><strong>Through:</strong> [Intermediate Authority, e.g. Council Manager]</p>
<p style="margin:8pt 0 2pt"><strong>Date:</strong> [DD Month, YYYY]</p>`,
    },
    {
        type: 'text',
        html: `<h2 style="text-align:center;margin:16pt 0 6pt">MONTHLY STAFF VERIFICATION REPORT FOR THE MONTH OF [MONTH YEAR]</h2>
<p>The staff verification schedule for [N] days started on [start date] to [end date] of [Month].</p>`,
    },

    // ── Executive Summary ──────────────────────────────────────────────────────
    {
        type: 'text',
        html: `<h3 style="margin:14pt 0 4pt">Executive Summary: Attendance</h3>
<p>The table below shows the overall attendance figures for the screening exercise.</p>`,
    },
    dataHint('Insert Attendance Summary Table here — use + Summary or + Data above'),
    {
        type: 'text',
        html: `<p>The [N] staff who attended screening showed a significant prevalence of elevated blood pressure. On average, males continue to exhibit higher measurements across both categories compared to females.</p>`,
    },

    // ── Demographic Analysis ───────────────────────────────────────────────────
    {
        type: 'text',
        html: `<h3 style="margin:14pt 0 4pt">Demographic Analysis</h3>
<h4 style="margin:6pt 0 2pt">Gender Ratio</h4>
<p>The total number of male and female staff for whom both Diastolic and Systolic blood pressure data was recorded is [N].</p>`,
    },
    dataHint('Insert Gender Ratio Table here (columns: Sex, Count)'),

    // ── BP Analysis ────────────────────────────────────────────────────────────
    {
        type: 'text',
        html: `<h3 style="margin:14pt 0 4pt">Blood Pressure (BP) Analysis</h3>
<p>The analysis covers both the overall average BP and the specific counts for individuals who fall into the defined high and low categories.</p>
<h4 style="margin:6pt 0 2pt">High and Low BP Counts</h4>
<p>The following counts are based on the specific thresholds defined: High Systolic ≥ 160 mmHg and High Diastolic &gt; 90 mmHg. Low thresholds: ≤ 90 mmHg (Systolic) and ≤ 60 mmHg (Diastolic).</p>`,
    },
    dataHint('Insert BP Type Threshold Table here (columns: BP Type, Threshold, Interpretation, Number of Staff)'),

    // ── Critical Findings ──────────────────────────────────────────────────────
    {
        type: 'text',
        html: `<h3 style="margin:14pt 0 4pt">Critical Findings</h3>
<p><strong>Severe Hypertension Risk:</strong> [N] staff members ([X]% of those screened) meet the criteria for severe hypertension with both Systolic ≥ 160 mmHg AND Diastolic ≥ 90 mmHg.</p>
<h4 style="margin:6pt 0 2pt">High Risk Staff List</h4>
<p>The following [N] staff members meet the criteria for Severe Hypertension in both Systolic (≥ 160 mmHg) and Diastolic (≥ 90 mmHg).</p>`,
    },
    dataHint('Insert High Risk Staff Table here (columns: Name, Designation, GL, Sys, Dia)'),

    // ── Blood Sugar ────────────────────────────────────────────────────────────
    {
        type: 'text',
        html: `<h3 style="margin:14pt 0 4pt">Blood Sugar Analysis</h3>
<p>The analysis covers fasting blood sugar (FBS) and random blood sugar (RBS) levels based on the defined thresholds.</p>
<h4 style="margin:6pt 0 2pt">High Sugar Level Counts</h4>
<p>High thresholds: FBS &gt; 115 mg/dL and RBS &gt; 180 mg/dL.</p>`,
    },
    dataHint('Insert Sugar Level Table here (columns: Sugar Type, Threshold, Interpretation, Number of Staff, Percentage)'),
    {
        type: 'text',
        html: `<h4 style="margin:6pt 0 2pt">High Sugar Staff List</h4>
<p>The following [N] staff members have elevated blood sugar levels.</p>`,
    },
    dataHint('Insert High Sugar Staff Table here (columns: Name, Sex, Designation, FBS, RBS)'),

    // ── Conclusion ─────────────────────────────────────────────────────────────
    {
        type: 'text',
        html: `<h3 style="margin:14pt 0 4pt">Conclusion and Recommendations</h3>
<p>The [Month YYYY] audit continues to reveal a critical public health risk within the workforce. With [N] staff members ([X]% of those screened) displaying severe hypertension (both systolic ≥ 160 and diastolic ≥ 90), immediate medical intervention is urgently required. The data confirms that males continue to exhibit significantly higher blood pressure readings compared to females across all measurements.</p>
<p><strong>Recommendations:</strong></p>
<ul>
  <li><strong>URGENT:</strong> [N] staff members ([X]%) have severe hypertension. Immediate medical referral to cardiologist is required.</li>
  <li><strong>HIGH PRIORITY:</strong> [N] staff members show elevated BP readings. Schedule follow-up screenings within 2 weeks and provide hypertension education materials.</li>
  <li><strong>HIGH PRIORITY:</strong> [N] staff members show high fasting blood sugar (FBS &gt; 115 mg/dL). Schedule diabetes screening and provide dietary counseling.</li>
  <li><strong>HIGH PRIORITY:</strong> [N] staff members show high random blood sugar (RBS &gt; 180 mg/dL). Refer for endocrinology assessment and blood glucose monitoring.</li>
  <li><strong>ATTENTION:</strong> [N] staff members show low BP (hypotension). Monitor for symptoms and refer for medical evaluation if symptomatic.</li>
</ul>`,
    },
    {
        type: 'text',
        html: `<p style="margin-top:24pt">&nbsp;</p>
<p>[Signature Name]</p>
<p>For: [Title / Department]</p>`,
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// General Business Report
// ─────────────────────────────────────────────────────────────────────────────

const GENERAL_REPORT = [
    {
        type: 'text',
        html: `<h1 style="text-align:center">[REPORT TITLE]</h1>
<p style="text-align:center;color:#6b7280">[Organisation / Department] &nbsp;·&nbsp; [Date]</p>
<hr style="border:none;border-top:1px solid #000;margin:8pt 0">`,
    },
    {
        type: 'text',
        html: `<h2>1. Executive Summary</h2>
<p>[Provide a brief overview of the report's purpose, key findings, and recommended actions. Keep this to 2–3 sentences.]</p>`,
    },
    dataHint('Insert Summary Table here — use + Summary above'),
    {
        type: 'text',
        html: `<h2>2. Background</h2>
<p>[Describe the context and reason for the report. Include any relevant history, previous audits, or triggering events.]</p>`,
    },
    {
        type: 'text',
        html: `<h2>3. Data Analysis</h2>
<p>[Describe the data set used, period covered, and methodology.]</p>`,
    },
    dataHint('Insert your main data table here — use + Data above'),
    {
        type: 'text',
        html: `<h3>3.1 Key Findings</h3>
<ul>
  <li>[Finding 1]</li>
  <li>[Finding 2]</li>
  <li>[Finding 3]</li>
</ul>`,
    },
    dataHint('Insert secondary data table here if needed'),
    {
        type: 'text',
        html: `<h2>4. Conclusion</h2>
<p>[Summarise the key takeaways from the analysis.]</p>
<h2>5. Recommendations</h2>
<ol>
  <li>[Recommendation 1]</li>
  <li>[Recommendation 2]</li>
  <li>[Recommendation 3]</li>
</ol>`,
    },
    {
        type: 'text',
        html: `<p style="margin-top:24pt">&nbsp;</p>
<p>[Prepared by: Name / Role]</p>
<p>[Date]</p>`,
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Meeting Minutes
// ─────────────────────────────────────────────────────────────────────────────

const MEETING_MINUTES = [
    {
        type: 'text',
        html: `<h1 style="text-align:center">MINUTES OF MEETING</h1>
<p style="text-align:center">[Committee / Team Name]</p>
<hr style="border:none;border-top:1px solid #000;margin:8pt 0">
<p><strong>Date:</strong> [DD Month, YYYY] &nbsp;&nbsp; <strong>Time:</strong> [HH:MM] &nbsp;&nbsp; <strong>Venue:</strong> [Location]</p>
<p><strong>Chairperson:</strong> [Name, Title]</p>`,
    },
    {
        type: 'text',
        html: `<h3>Attendance</h3>
<p><strong>Present:</strong></p>
<ol>
  <li>[Name, Title]</li>
  <li>[Name, Title]</li>
  <li>[Name, Title]</li>
</ol>
<p><strong>Apologies:</strong></p>
<ul>
  <li>[Name, Title]</li>
</ul>`,
    },
    dataHint('Insert Attendance data table here if available'),
    {
        type: 'text',
        html: `<h3>Agenda Item 1: [Item Title]</h3>
<p>[Summary of discussion, decisions, and action points.]</p>
<p><strong>Decision:</strong> [State the decision made, if any.]</p>
<p><strong>Action:</strong> [Who does what by when.]</p>`,
    },
    {
        type: 'text',
        html: `<h3>Agenda Item 2: [Item Title]</h3>
<p>[Summary of discussion, decisions, and action points.]</p>
<p><strong>Decision:</strong> [State the decision made, if any.]</p>
<p><strong>Action:</strong> [Who does what by when.]</p>`,
    },
    {
        type: 'text',
        html: `<h3>Any Other Business</h3>
<p>[Record any other matters raised outside the agenda.]</p>
<h3>Date of Next Meeting</h3>
<p>[DD Month, YYYY at HH:MM, Venue]</p>
<p style="margin-top:24pt">&nbsp;</p>
<p>[Minutes recorded by: Name]</p>
<p>[Approved by: Chairperson Name]</p>`,
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Audit / Inspection Report
// ─────────────────────────────────────────────────────────────────────────────

const AUDIT_REPORT = [
    {
        type: 'text',
        html: `<h1 style="text-align:center">[AUDIT / INSPECTION REPORT TITLE]</h1>
<p style="text-align:center">[Period: Month YYYY – Month YYYY]</p>
<hr style="border:none;border-top:1px solid #000;margin:8pt 0">
<p><strong>Audited By:</strong> [Name / Unit] &nbsp;&nbsp; <strong>Date:</strong> [DD Month, YYYY]</p>`,
    },
    {
        type: 'text',
        html: `<h2>1. Scope and Objectives</h2>
<p>[Describe what was audited, the period under review, and the objectives of the audit.]</p>`,
    },
    {
        type: 'text',
        html: `<h2>2. Summary of Findings</h2>`,
    },
    dataHint('Insert Findings Summary Table here (e.g. Category, Count, Status)'),
    {
        type: 'text',
        html: `<h2>3. Detailed Findings</h2>
<h3>3.1 [Finding Category 1]</h3>
<p>[Describe the finding, evidence, and impact.]</p>`,
    },
    dataHint('Insert supporting data table for Finding 1'),
    {
        type: 'text',
        html: `<h3>3.2 [Finding Category 2]</h3>
<p>[Describe the finding, evidence, and impact.]</p>`,
    },
    dataHint('Insert supporting data table for Finding 2'),
    {
        type: 'text',
        html: `<h2>4. Risk Assessment</h2>
<p>[Summarise the risks identified and their severity level.]</p>`,
    },
    dataHint('Insert Risk Matrix / Assessment Table here'),
    {
        type: 'text',
        html: `<h2>5. Recommendations</h2>
<ol>
  <li><strong>[Priority Level]:</strong> [Recommendation]</li>
  <li><strong>[Priority Level]:</strong> [Recommendation]</li>
  <li><strong>[Priority Level]:</strong> [Recommendation]</li>
</ol>
<h2>6. Management Response</h2>
<p>[Record management's response to the findings and agreed action plan.]</p>
<p style="margin-top:24pt">&nbsp;</p>
<p>[Lead Auditor: Name]</p>
<p>[Approved by: Name, Title]</p>`,
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Monthly Sales Report
// ─────────────────────────────────────────────────────────────────────────────

const MONTHLY_SALES_REPORT = [
    {
        type: 'text',
        html: `<h1 style="text-align:center">[ORGANISATION NAME]</h1>
<p style="text-align:center;color:#6b7280">Monthly Sales Performance Report &nbsp;·&nbsp; [Month, YYYY]</p>
<hr style="border:none;border-top:2px solid #000;margin:8pt 0">`,
    },
    {
        type: 'text',
        html: `<h2>1. Executive Summary</h2>
<p>This report covers the sales performance for <strong>[Month YYYY]</strong>. Total revenue for the period was <strong>[₦/$ X,XXX,XXX]</strong>, representing a <strong>[X%]</strong> change from the previous month. [Brief narrative of overall performance — above/below target, standout regions or products.]</p>`,
    },
    dataHint('Insert Sales Summary Table here (columns: Product, Region, Units Sold, Revenue, Target, Status)'),
    {
        type: 'text',
        html: `<h2>2. Regional Breakdown</h2>
<p>The table below shows performance segmented by sales region for the period.</p>`,
    },
    dataHint('Insert Regional Performance Table here (columns: Region, Units Sold, Revenue, Target, Variance, %)'),
    {
        type: 'text',
        html: `<h2>3. Top Performing Products</h2>
<p>The following products exceeded their monthly targets:</p>`,
    },
    dataHint('Insert Top Products Table here (columns: Product, Units Sold, Revenue, Target, Status)'),
    {
        type: 'text',
        html: `<h2>4. Performance vs. Target</h2>
<p><strong>Overall Attainment:</strong> [X]% of total monthly target achieved.</p>
<ul>
  <li><strong>Above Target:</strong> [N] products / [N] regions</li>
  <li><strong>Below Target:</strong> [N] products / [N] regions</li>
  <li><strong>Key Risk:</strong> [Describe the biggest shortfall and its cause]</li>
</ul>`,
    },
    {
        type: 'text',
        html: `<h2>5. Conclusion &amp; Next Steps</h2>
<p>[Summarise key outcomes and recommended actions for the following month.]</p>
<ol>
  <li>[Action 1 — Owner, Deadline]</li>
  <li>[Action 2 — Owner, Deadline]</li>
  <li>[Action 3 — Owner, Deadline]</li>
</ol>
<p style="margin-top:24pt">[Prepared by: Name / Role] &nbsp;&nbsp; [Date]</p>`,
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Project Status Report
// ─────────────────────────────────────────────────────────────────────────────

const PROJECT_STATUS_REPORT = [
    {
        type: 'text',
        html: `<h1 style="text-align:center">PROJECT STATUS REPORT</h1>
<p style="text-align:center;color:#6b7280">[Project Name] &nbsp;·&nbsp; Reporting Period: [Month YYYY]</p>
<hr style="border:none;border-top:2px solid #000;margin:8pt 0">
<p><strong>Project Manager:</strong> [Name] &nbsp;&nbsp; <strong>Department:</strong> [Dept] &nbsp;&nbsp; <strong>Report Date:</strong> [DD Month YYYY]</p>`,
    },
    {
        type: 'text',
        html: `<h2>1. Status Overview</h2>
<table style="border-collapse:collapse;width:60%">
  <tbody>
    <tr><td style="border:1px solid #000;padding:4px 8px;font-weight:600;background:#f3f4f6">Overall Status</td><td style="border:1px solid #000;padding:4px 8px">[🟢 On Track / 🟡 At Risk / 🔴 Delayed]</td></tr>
    <tr><td style="border:1px solid #000;padding:4px 8px;font-weight:600;background:#f3f4f6">% Complete</td><td style="border:1px solid #000;padding:4px 8px">[X]%</td></tr>
    <tr><td style="border:1px solid #000;padding:4px 8px;font-weight:600;background:#f3f4f6">Planned End Date</td><td style="border:1px solid #000;padding:4px 8px">[DD Month YYYY]</td></tr>
    <tr><td style="border:1px solid #000;padding:4px 8px;font-weight:600;background:#f3f4f6">Revised End Date</td><td style="border:1px solid #000;padding:4px 8px">[DD Month YYYY / N/A]</td></tr>
  </tbody>
</table>`,
    },
    {
        type: 'text',
        html: `<h2>2. Milestones &amp; Tasks</h2>
<p>Current status of key project milestones for this reporting period:</p>`,
    },
    dataHint('Insert Milestones / Tasks Table here (columns: Task, Owner, Due Date, Status, % Done)'),
    {
        type: 'text',
        html: `<h2>3. Risks &amp; Issues</h2>
<p>The following risks and issues have been identified this period:</p>`,
    },
    dataHint('Insert Risks Table here (columns: Risk/Issue, Impact, Likelihood, Owner, Mitigation, Status)'),
    {
        type: 'text',
        html: `<h2>4. Resource Summary</h2>
<p>[Describe team capacity, resource constraints, or changes since last report.]</p>`,
    },
    dataHint('Insert Resource Allocation Table here if available (columns: Team Member, Role, Hours Planned, Hours Actual)'),
    {
        type: 'text',
        html: `<h2>5. Next Steps</h2>
<ol>
  <li>[Deliverable — Owner — Target date]</li>
  <li>[Deliverable — Owner — Target date]</li>
  <li>[Deliverable — Owner — Target date]</li>
</ol>
<p style="margin-top:24pt">[Project Manager: Name] &nbsp;&nbsp; [Date]</p>`,
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Financial Summary Report
// ─────────────────────────────────────────────────────────────────────────────

const FINANCIAL_SUMMARY_REPORT = [
    {
        type: 'text',
        html: `<h1 style="text-align:center">FINANCIAL SUMMARY REPORT</h1>
<p style="text-align:center;color:#6b7280">[Organisation Name] &nbsp;·&nbsp; Period: [Month/Quarter YYYY]</p>
<hr style="border:none;border-top:2px solid #000;margin:8pt 0">
<p><strong>Prepared by:</strong> [Finance Team / Name] &nbsp;&nbsp; <strong>Date:</strong> [DD Month YYYY]</p>`,
    },
    {
        type: 'text',
        html: `<h2>1. Revenue &amp; Expenditure Overview</h2>
<p>The table below provides a high-level summary of income and expenditure for the period.</p>`,
    },
    dataHint('Insert Revenue & Expenditure Summary Table here (columns: Category, Budgeted, Actual, Variance, Variance %)'),
    {
        type: 'text',
        html: `<h2>2. Detailed Line Items</h2>
<p>Full breakdown of transactions for the reporting period:</p>`,
    },
    dataHint('Insert Detailed Transactions Table here (columns: Date, Description, Category, Debit, Credit, Balance)'),
    {
        type: 'text',
        html: `<h2>3. Variance Analysis</h2>
<p><strong>Total Revenue:</strong> [₦/$ X,XXX,XXX] — [X%] [above/below] budget.<br>
<strong>Total Expenditure:</strong> [₦/$ X,XXX,XXX] — [X%] [above/below] budget.<br>
<strong>Net Position:</strong> [Surplus/Deficit] of [₦/$ X,XXX,XXX].</p>
<p>[Explain significant variances — which line items drove the gap and why.]</p>`,
    },
    dataHint('Insert Period Comparison Table here (columns: Category, This Period, Last Period, Change, Change %)'),
    {
        type: 'text',
        html: `<h2>4. Outlook &amp; Recommendations</h2>
<p>[Forecast for the next period. Recommendations for budget adjustments or cost controls.]</p>
<ol>
  <li>[Recommendation 1]</li>
  <li>[Recommendation 2]</li>
</ol>
<p style="margin-top:24pt">[Authorised by: Name, Title] &nbsp;&nbsp; [Date]</p>`,
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// HR Roster Report
// ─────────────────────────────────────────────────────────────────────────────

const HR_ROSTER_REPORT = [
    {
        type: 'text',
        html: `<h1 style="text-align:center">STAFF ROSTER REPORT</h1>
<p style="text-align:center;color:#6b7280">[Organisation Name] — [Department / All Departments] &nbsp;·&nbsp; [Month YYYY]</p>
<hr style="border:none;border-top:2px solid #000;margin:8pt 0">
<p><strong>Prepared by:</strong> [HR Department] &nbsp;&nbsp; <strong>Date:</strong> [DD Month YYYY]</p>`,
    },
    {
        type: 'text',
        html: `<h2>1. Department Overview</h2>
<p>Total headcount as at <strong>[DD Month YYYY]</strong>: <strong>[N] staff</strong>.</p>
<ul>
  <li>Active: [N]</li>
  <li>On Leave: [N]</li>
  <li>Probation: [N]</li>
</ul>`,
    },
    dataHint('Insert Headcount by Department Table here (columns: Department, Active, On Leave, Probation, Total)'),
    {
        type: 'text',
        html: `<h2>2. New Hires &amp; Exits</h2>
<h3>New Hires This Period</h3>`,
    },
    dataHint('Insert New Hires Table here (columns: Employee_ID, Full_Name, Department, Role, Hire_Date, Grade)'),
    {
        type: 'text',
        html: `<h3>Staff Exits This Period</h3>`,
    },
    dataHint('Insert Exits Table here (columns: Employee_ID, Full_Name, Department, Exit_Date, Reason)'),
    {
        type: 'text',
        html: `<h2>3. Full Employee Listing</h2>
<p>Complete roster of staff as at the reporting date:</p>`,
    },
    dataHint('Insert Full Employee Roster Table here (columns: Employee_ID, Full_Name, Department, Role, Grade, Status)'),
    {
        type: 'text',
        html: `<h2>4. Summary Statistics</h2>
<ul>
  <li><strong>Average Tenure:</strong> [X] years</li>
  <li><strong>Gender Split:</strong> Male [N] ([X%]) / Female [N] ([X%])</li>
  <li><strong>Highest Grade:</strong> [GL XX] — [N] staff</li>
  <li><strong>Salary Range:</strong> ₦[XX,XXX] – ₦[X,XXX,XXX]</li>
</ul>
<p style="margin-top:24pt">[HR Manager: Name] &nbsp;&nbsp; [Date]</p>`,
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Inventory Report
// ─────────────────────────────────────────────────────────────────────────────

const INVENTORY_REPORT = [
    {
        type: 'text',
        html: `<h1 style="text-align:center">INVENTORY STATUS REPORT</h1>
<p style="text-align:center;color:#6b7280">[Organisation / Store Name] &nbsp;·&nbsp; As at [DD Month YYYY]</p>
<hr style="border:none;border-top:2px solid #000;margin:8pt 0">
<p><strong>Prepared by:</strong> [Stores / Procurement Officer] &nbsp;&nbsp; <strong>Date:</strong> [DD Month YYYY]</p>`,
    },
    {
        type: 'text',
        html: `<h2>1. Stock Overview</h2>
<p>Total SKUs managed: <strong>[N]</strong>. Total stock value (at cost): <strong>₦[X,XXX,XXX]</strong>.</p>
<ul>
  <li>Items above reorder level: [N]</li>
  <li><strong>Items at or below reorder level (action required): [N]</strong></li>
  <li>Out of stock: [N]</li>
</ul>`,
    },
    {
        type: 'text',
        html: `<h2>2. Low Stock Alerts</h2>
<p>The following items are at or below their reorder level and require immediate procurement action:</p>`,
    },
    dataHint('Insert Low Stock Table here — filter Stock_Qty <= Reorder_Level (columns: Item_Code, Product_Name, Category, Stock_Qty, Reorder_Level, Supplier)'),
    {
        type: 'text',
        html: `<h2>3. Full Inventory Listing</h2>
<p>Complete stock position as at the reporting date:</p>`,
    },
    dataHint('Insert Full Inventory Table here (columns: Item_Code, Product_Name, Category, Stock_Qty, Reorder_Level, Unit_Cost, Supplier, Last_Restocked)'),
    {
        type: 'text',
        html: `<h2>4. Reorder Recommendations</h2>
<ol>
  <li><strong>[Item_Code] [Product_Name]</strong> — Current stock: [N], Reorder qty: [N], Supplier: [Name]</li>
  <li><strong>[Item_Code] [Product_Name]</strong> — Current stock: [N], Reorder qty: [N], Supplier: [Name]</li>
  <li><strong>[Item_Code] [Product_Name]</strong> — Current stock: [N], Reorder qty: [N], Supplier: [Name]</li>
</ol>`,
    },
    {
        type: 'text',
        html: `<h2>5. Supplier Summary</h2>`,
    },
    dataHint('Insert Supplier Summary Table here (columns: Supplier, Items Supplied, Total Stock Value)'),
    {
        type: 'text',
        html: `<p style="margin-top:24pt">[Stores Officer: Name] &nbsp;&nbsp; [Approved by: Name, Title] &nbsp;&nbsp; [Date]</p>`,
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Exported catalogue
// ─────────────────────────────────────────────────────────────────────────────

export const REPORT_TEMPLATES = [
    {
        id: 'staff-health',
        name: 'Monthly Staff Health / Screening Report',
        description: 'Official government-style report covering staff attendance, BP analysis, blood sugar analysis, high-risk staff lists, and recommendations.',
        category: 'Government / HR',
        icon: 'health',
        blocks: STAFF_HEALTH_REPORT,
    },
    {
        id: 'general-report',
        name: 'General Business Report',
        description: 'Standard report with executive summary, background, data analysis, conclusions, and recommendations.',
        category: 'Business',
        icon: 'document',
        blocks: GENERAL_REPORT,
    },
    {
        id: 'meeting-minutes',
        name: 'Meeting Minutes',
        description: 'Formal minutes template with attendance, agenda items, decisions, and action points.',
        category: 'Administrative',
        icon: 'meeting',
        blocks: MEETING_MINUTES,
    },
    {
        id: 'audit-report',
        name: 'Audit / Inspection Report',
        description: 'Structured audit report with scope, findings, risk assessment, and management response.',
        category: 'Compliance',
        icon: 'audit',
        blocks: AUDIT_REPORT,
    },
    {
        id: 'monthly-sales',
        name: 'Monthly Sales Report',
        description: 'One-click sales report: executive summary, regional breakdown, top products, and performance vs. target.',
        category: 'Business',
        icon: 'document',
        blocks: MONTHLY_SALES_REPORT,
    },
    {
        id: 'project-status',
        name: 'Project Status Report',
        description: 'Track project health with status indicators, milestone table, risks, resource summary, and next steps.',
        category: 'Business',
        icon: 'document',
        blocks: PROJECT_STATUS_REPORT,
    },
    {
        id: 'financial-summary',
        name: 'Financial Summary Report',
        description: 'Revenue & expenditure overview, detailed line items, variance analysis, and period comparison.',
        category: 'Business',
        icon: 'audit',
        blocks: FINANCIAL_SUMMARY_REPORT,
    },
    {
        id: 'hr-roster',
        name: 'HR Roster Report',
        description: 'Full staff roster with headcount by department, new hires, exits, and summary statistics.',
        category: 'Government / HR',
        icon: 'health',
        blocks: HR_ROSTER_REPORT,
    },
    {
        id: 'inventory-report',
        name: 'Inventory Status Report',
        description: 'Stock overview, low-stock alerts, full inventory table, reorder recommendations, and supplier summary.',
        category: 'Business',
        icon: 'document',
        blocks: INVENTORY_REPORT,
    },
];
