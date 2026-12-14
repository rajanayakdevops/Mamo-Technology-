import{j as e,I as ie}from"./index-7pEpdR7R.js";import{r,D as P,T as O,P as B,ac as ae,q as le,p as H,l as k,a5 as U,f as oe,aI as me,aJ as ce,a8 as pe,F as ue,j as De}from"./vendor-icons-E6CzY3x3.js";import"./vendor-recharts-DmNUUKF3.js";import"./vendor-pdf-DvlTkYrV.js";import"./vendor-supabase-D2gm834s.js";function Se({onMenuToggle:y,companyId:a,countryCode:j="IN"}){const V=j==="AE"?"AED ":"₹",[E,h]=r.useState([]),[w,u]=r.useState(!0),[l,z]=r.useState(""),[f,T]=r.useState("all"),[v,M]=r.useState("all"),[D,L]=r.useState("all"),[C,F]=r.useState("date_desc"),[o,d]=r.useState([]),[de,Ne]=r.useState("table"),[R,N]=r.useState(!1),[X,A]=r.useState(!1),[I,x]=r.useState(""),[_,J]=r.useState([]),[q,W]=r.useState([]),[$,xe]=r.useState([]);r.useEffect(()=>{Y(),G(),K()},[a]);async function Y(){try{u(!0);const s=localStorage.getItem("supabase.auth.token");if(!s){console.warn("No auth token found"),u(!1);return}const n=await fetch("/api/rest/v1/expenses",{headers:{Authorization:`Bearer ${s}`,"Content-Type":"application/json",...a&&{"X-Company-ID":a}}});if(!n.ok)throw new Error("Failed to load expenses");const t=await n.json();h(t.data||[])}catch(s){console.error("Error loading expenses:",s)}finally{u(!1)}}async function G(){try{const s=localStorage.getItem("supabase.auth.token");if(!s)return;const n=await fetch("/api/rest/v1/employees",{headers:{Authorization:`Bearer ${s}`,"Content-Type":"application/json",...a&&{"X-Company-ID":a}}});if(n.ok){const t=await n.json();J(t.data||[])}}catch(s){console.error("Error loading employees:",s)}}async function K(){try{const s=localStorage.getItem("supabase.auth.token");if(!s)return;const n=await fetch("/api/rest/v1/expense-categories",{headers:{Authorization:`Bearer ${s}`,"Content-Type":"application/json",...a&&{"X-Company-ID":a}}});if(n.ok){const t=await n.json();W(t.data||[])}}catch(s){console.error("Error loading categories:",s)}}async function Q(s){try{A(!0),x("");const n=localStorage.getItem("supabase.auth.token");if(!n)throw new Error("No authentication token found");const t=await fetch("/api/rest/v1/expenses",{method:"POST",headers:{Authorization:`Bearer ${n}`,"Content-Type":"application/json",...a&&{"X-Company-ID":a}},body:JSON.stringify(s)}),g=await t.json();if(!t.ok)throw new Error(g.message||"Failed to add expense");x("Expense added successfully!"),h(c=>[g.data,...c]),setTimeout(()=>{N(!1),x("")},1500)}catch(n){console.error("Error adding expense:",n),x(n.message||"Failed to add expense. Please try again.")}finally{A(!1)}}r.useEffect(()=>{setTimeout(()=>{E.length===0&&h([{id:1,expenseNumber:"EXP-001",date:"2024-01-20",description:"Flight to Mumbai",category:"Travel",amount:8500,status:"Approved",employee:"John Doe",employeeAvatar:"JD",receipt:!0,submittedDate:"2024-01-20",approvedDate:"2024-01-21",approver:"Sarah Manager",paymentMethod:"Corporate Card",tags:["Business Travel","Client Meeting"]},{id:2,expenseNumber:"EXP-002",date:"2024-01-19",description:"MacBook Pro for development team",category:"Equipment",amount:165e3,status:"Pending",employee:"Jane Smith",employeeAvatar:"JS",receipt:!0,submittedDate:"2024-01-19",paymentMethod:"Purchase Order",tags:["Equipment","Development","Urgent"]},{id:3,expenseNumber:"EXP-003",date:"2024-01-18",description:"Client lunch at Taj Hotel",category:"Meals & Entertainment",amount:4250,status:"Rejected",employee:"Mike Johnson",employeeAvatar:"MJ",receipt:!1,submittedDate:"2024-01-18",rejectedDate:"2024-01-19",rejectionReason:"Receipt not provided",paymentMethod:"Personal - Reimbursement",tags:["Client Entertainment"]},{id:4,expenseNumber:"EXP-004",date:"2024-01-17",description:"Office supplies and stationery",category:"Office Supplies",amount:2890,status:"Approved",employee:"Sarah Wilson",employeeAvatar:"SW",receipt:!0,submittedDate:"2024-01-17",approvedDate:"2024-01-18",paymentMethod:"Petty Cash",tags:["Office","Supplies"]},{id:5,expenseNumber:"EXP-005",date:"2024-01-16",description:"Adobe Creative Suite Annual License",category:"Software",amount:52800,status:"Paid",employee:"David Lee",employeeAvatar:"DL",receipt:!0,submittedDate:"2024-01-16",approvedDate:"2024-01-17",paidDate:"2024-01-19",paymentMethod:"Bank Transfer",tags:["Software","License","Design Team"]},{id:6,expenseNumber:"EXP-006",date:"2024-01-15",description:"Uber rides for client meetings",category:"Transportation",amount:1250,status:"Draft",employee:"Emma Davis",employeeAvatar:"ED",receipt:!0,paymentMethod:"Personal - Reimbursement",tags:["Transportation","Client Meetings"]}]),u(!1)},500)},[a,E.length]);const i=[...E.filter(s=>{const n=s.description.toLowerCase().includes(l.toLowerCase())||s.employee.toLowerCase().includes(l.toLowerCase())||s.category.toLowerCase().includes(l.toLowerCase())||s.expenseNumber.toLowerCase().includes(l.toLowerCase()),t=f==="all"||s.status.toLowerCase()===f.toLowerCase(),g=v==="all"||s.category===v,c=new Date(s.date),p=new Date,te=new Date(p.getFullYear(),p.getMonth(),1),re=new Date(p.setDate(p.getDate()-p.getDay()));let b=!0;return D==="today"?b=c.toDateString()===new Date().toDateString():D==="week"?b=c>=re:D==="month"&&(b=c>=te),n&&t&&g&&b})].sort((s,n)=>{switch(C){case"date_desc":return new Date(n.date)-new Date(s.date);case"date_asc":return new Date(s.date)-new Date(n.date);case"amount_desc":return n.amount-s.amount;case"amount_asc":return s.amount-n.amount;case"status":return s.status.localeCompare(n.status);default:return 0}}),Z=i.reduce((s,n)=>s+n.amount,0),m={total:i.length,approved:i.filter(s=>s.status==="Approved").length,pending:i.filter(s=>s.status==="Pending").length,rejected:i.filter(s=>s.status==="Rejected").length,draft:i.filter(s=>s.status==="Draft").length,paid:i.filter(s=>s.status==="Paid").length},ee=s=>{d(s?i.map(n=>n.id):[])},se=(s,n)=>{d(n?[...o,s]:o.filter(t=>t!==s))},ne=s=>{switch(s.toLowerCase()){case"approved":return e.jsxDEV(k,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:324,columnNumber:31},this);case"pending":return e.jsxDEV(De,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:325,columnNumber:30},this);case"rejected":return e.jsxDEV(U,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:326,columnNumber:31},this);case"paid":return e.jsxDEV(k,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:327,columnNumber:27},this);case"draft":return e.jsxDEV(ue,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:328,columnNumber:28},this);default:return e.jsxDEV(H,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:329,columnNumber:23},this)}},S=s=>{switch(s.toLowerCase()){case"approved":return"#10b981";case"pending":return"#f59e0b";case"rejected":return"#ef4444";case"paid":return"#06b6d4";case"draft":return"#6b7280";default:return"#6b7280"}};return e.jsxDEV(e.Fragment,{children:[e.jsxDEV("div",{className:"topbar",children:[e.jsxDEV("div",{style:{display:"flex",alignItems:"center",gap:10,flex:1,minWidth:0},children:[e.jsxDEV("button",{className:"mobile-menu-btn",type:"button",onClick:y,"aria-label":"Open menu",children:e.jsxDEV("div",{style:{width:18,height:18,display:"flex",alignItems:"center",justifyContent:"center"},children:"☰"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:349,columnNumber:13},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:348,columnNumber:11},this),e.jsxDEV("div",{className:"topbar-left-block",children:[e.jsxDEV("div",{className:"topbar-title",children:"Expenses"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:352,columnNumber:13},this),e.jsxDEV("div",{className:"topbar-subtitle",children:"Track and manage business expenses"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:353,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:351,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:347,columnNumber:9},this),e.jsxDEV("div",{style:{display:"flex",alignItems:"center",gap:10},children:[o.length>0&&e.jsxDEV(e.Fragment,{children:[e.jsxDEV("button",{className:"secondary-button",type:"button",children:[e.jsxDEV(P,{size:15},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:360,columnNumber:17},this),"Export Selected (",o.length,")"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:359,columnNumber:15},this),e.jsxDEV("button",{className:"secondary-button",type:"button",children:[e.jsxDEV(O,{size:15},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:364,columnNumber:17},this),"Delete Selected"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:363,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:358,columnNumber:13},this),e.jsxDEV("button",{className:"secondary-button",type:"button",children:[e.jsxDEV(P,{size:15},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:370,columnNumber:13},this)," Export All"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:369,columnNumber:11},this),e.jsxDEV("button",{className:"primary-button",type:"button",onClick:()=>N(!0),children:[e.jsxDEV(B,{size:15},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:373,columnNumber:13},this)," Add Expense"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:372,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:356,columnNumber:9},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:346,columnNumber:7},this),e.jsxDEV("div",{className:"page-body",children:[e.jsxDEV("div",{className:"expense-stats-bar",children:[e.jsxDEV("div",{className:"stat-item",children:[e.jsxDEV("span",{className:"stat-number",children:m.total},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:382,columnNumber:13},this),e.jsxDEV("span",{className:"stat-label",children:"Total"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:383,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:381,columnNumber:11},this),e.jsxDEV("div",{className:"stat-separator"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:385,columnNumber:11},this),e.jsxDEV("div",{className:"stat-item approved",children:[e.jsxDEV("span",{className:"stat-number",children:m.approved},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:387,columnNumber:13},this),e.jsxDEV("span",{className:"stat-label",children:"Approved"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:388,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:386,columnNumber:11},this),e.jsxDEV("div",{className:"stat-item pending",children:[e.jsxDEV("span",{className:"stat-number",children:m.pending},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:391,columnNumber:13},this),e.jsxDEV("span",{className:"stat-label",children:"Pending"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:392,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:390,columnNumber:11},this),e.jsxDEV("div",{className:"stat-item rejected",children:[e.jsxDEV("span",{className:"stat-number",children:m.rejected},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:395,columnNumber:13},this),e.jsxDEV("span",{className:"stat-label",children:"Rejected"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:396,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:394,columnNumber:11},this),e.jsxDEV("div",{className:"stat-item paid",children:[e.jsxDEV("span",{className:"stat-number",children:m.paid},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:399,columnNumber:13},this),e.jsxDEV("span",{className:"stat-label",children:"Paid"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:400,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:398,columnNumber:11},this),e.jsxDEV("div",{className:"stat-separator"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:402,columnNumber:11},this),e.jsxDEV("div",{className:"stat-item total-amount",children:[e.jsxDEV("span",{className:"stat-number",children:[V,Z.toLocaleString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:404,columnNumber:13},this),e.jsxDEV("span",{className:"stat-label",children:"Total Amount"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:405,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:403,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:380,columnNumber:9},this),e.jsxDEV("div",{className:"table-card enhanced-table",children:[e.jsxDEV("div",{className:"table-card-header",children:[e.jsxDEV("div",{className:"table-header-left",children:[e.jsxDEV("span",{className:"table-card-title",children:"All Expenses"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:412,columnNumber:15},this),e.jsxDEV("span",{className:"table-card-count",children:i.length},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:413,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:411,columnNumber:13},this),e.jsxDEV("div",{className:"table-header-actions",children:[e.jsxDEV("div",{className:"filter-group",children:[e.jsxDEV("select",{className:"filter-select",value:D,onChange:s=>L(s.target.value),children:[e.jsxDEV("option",{value:"all",children:"All Dates"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:424,columnNumber:19},this),e.jsxDEV("option",{value:"today",children:"Today"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:425,columnNumber:19},this),e.jsxDEV("option",{value:"week",children:"This Week"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:426,columnNumber:19},this),e.jsxDEV("option",{value:"month",children:"This Month"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:427,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:419,columnNumber:17},this),e.jsxDEV("select",{className:"filter-select",value:f,onChange:s=>T(s.target.value),children:[e.jsxDEV("option",{value:"all",children:"All Status"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:435,columnNumber:19},this),e.jsxDEV("option",{value:"pending",children:"Pending"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:436,columnNumber:19},this),e.jsxDEV("option",{value:"approved",children:"Approved"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:437,columnNumber:19},this),e.jsxDEV("option",{value:"rejected",children:"Rejected"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:438,columnNumber:19},this),e.jsxDEV("option",{value:"paid",children:"Paid"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:439,columnNumber:19},this),e.jsxDEV("option",{value:"draft",children:"Draft"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:440,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:430,columnNumber:17},this),e.jsxDEV("select",{className:"filter-select",value:v,onChange:s=>M(s.target.value),children:[e.jsxDEV("option",{value:"all",children:"All Categories"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:448,columnNumber:19},this),e.jsxDEV("option",{value:"Travel",children:"Travel"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:449,columnNumber:19},this),e.jsxDEV("option",{value:"Equipment",children:"Equipment"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:450,columnNumber:19},this),e.jsxDEV("option",{value:"Meals & Entertainment",children:"Meals & Entertainment"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:451,columnNumber:19},this),e.jsxDEV("option",{value:"Office Supplies",children:"Office Supplies"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:452,columnNumber:19},this),e.jsxDEV("option",{value:"Software",children:"Software"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:453,columnNumber:19},this),e.jsxDEV("option",{value:"Transportation",children:"Transportation"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:454,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:443,columnNumber:17},this),e.jsxDEV("select",{className:"filter-select",value:C,onChange:s=>F(s.target.value),children:[e.jsxDEV("option",{value:"date_desc",children:"Latest First"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:462,columnNumber:19},this),e.jsxDEV("option",{value:"date_asc",children:"Oldest First"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:463,columnNumber:19},this),e.jsxDEV("option",{value:"amount_desc",children:"Highest Amount"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:464,columnNumber:19},this),e.jsxDEV("option",{value:"amount_asc",children:"Lowest Amount"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:465,columnNumber:19},this),e.jsxDEV("option",{value:"status",children:"By Status"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:466,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:457,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:418,columnNumber:15},this),e.jsxDEV("div",{className:"search-wrap enhanced-search",children:[e.jsxDEV("span",{className:"search-icon",children:e.jsxDEV(ae,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:471,columnNumber:47},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:471,columnNumber:17},this),e.jsxDEV("input",{className:"search-input",value:l,onChange:s=>z(s.target.value),placeholder:"Search expenses, employees, categories..."},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:472,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:470,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:416,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:410,columnNumber:11},this),w?e.jsxDEV("div",{className:"loading-state",children:[e.jsxDEV("div",{className:"loading-spinner"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:484,columnNumber:15},this),e.jsxDEV("span",{children:"Loading expenses..."},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:485,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:483,columnNumber:13},this):i.length>0?e.jsxDEV("div",{className:"table-scroll-wrapper enhanced-scroll",children:e.jsxDEV("table",{className:"expenses-table",children:[e.jsxDEV("thead",{children:e.jsxDEV("tr",{children:[e.jsxDEV("th",{className:"checkbox-col",children:e.jsxDEV("input",{type:"checkbox",checked:o.length===i.length&&i.length>0,onChange:s=>ee(s.target.checked)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:493,columnNumber:23},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:492,columnNumber:21},this),e.jsxDEV("th",{children:"Expense #"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:499,columnNumber:21},this),e.jsxDEV("th",{children:"Description"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:500,columnNumber:21},this),e.jsxDEV("th",{children:"Employee"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:501,columnNumber:21},this),e.jsxDEV("th",{children:"Category"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:502,columnNumber:21},this),e.jsxDEV("th",{children:"Date"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:503,columnNumber:21},this),e.jsxDEV("th",{children:"Amount"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:504,columnNumber:21},this),e.jsxDEV("th",{children:"Status"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:505,columnNumber:21},this),e.jsxDEV("th",{children:"Receipt"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:506,columnNumber:21},this),e.jsxDEV("th",{children:"Actions"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:507,columnNumber:21},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:491,columnNumber:19},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:490,columnNumber:17},this),e.jsxDEV("tbody",{children:i.map(s=>{var n;return e.jsxDEV("tr",{className:o.includes(s.id)?"selected":"",children:[e.jsxDEV("td",{className:"checkbox-col",children:e.jsxDEV("input",{type:"checkbox",checked:o.includes(s.id),onChange:t=>se(s.id,t.target.checked)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:517,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:516,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("div",{className:"expense-number",children:[e.jsxDEV("span",{className:"expense-id",children:s.expenseNumber},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:525,columnNumber:27},this),e.jsxDEV("div",{className:"expense-tags",children:(n=s.tags)==null?void 0:n.slice(0,2).map(t=>e.jsxDEV("span",{className:"expense-tag",children:t},t,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:528,columnNumber:31},this))},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:526,columnNumber:27},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:524,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:523,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("div",{className:"expense-description",children:[e.jsxDEV("span",{className:"desc-text",children:s.description},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:535,columnNumber:27},this),e.jsxDEV("span",{className:"desc-method",children:s.paymentMethod},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:536,columnNumber:27},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:534,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:533,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("div",{className:"employee-info",children:[e.jsxDEV("div",{className:"employee-avatar",children:s.employeeAvatar},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:541,columnNumber:27},this),e.jsxDEV("span",{className:"employee-name",children:s.employee},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:542,columnNumber:27},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:540,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:539,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("span",{className:"category-badge",children:[e.jsxDEV(le,{size:12},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:547,columnNumber:27},this),s.category]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:546,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:545,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("div",{className:"date-info",children:[e.jsxDEV("span",{className:"expense-date",children:new Date(s.date).toLocaleDateString("en-IN")},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:553,columnNumber:27},this),e.jsxDEV("span",{className:"submitted-date",children:["Submitted ",new Date(s.submittedDate).toLocaleDateString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:554,columnNumber:27},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:552,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:551,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("span",{className:"expense-amount",children:[V,s.amount.toLocaleString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:560,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:559,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("div",{className:"status-container",children:[e.jsxDEV("span",{className:"status-badge enhanced",style:{background:`${S(s.status)}15`,color:S(s.status),border:`1px solid ${S(s.status)}30`},children:[ne(s.status),s.status]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:564,columnNumber:27},this),s.rejectionReason&&e.jsxDEV("div",{className:"rejection-reason",title:s.rejectionReason,children:e.jsxDEV(H,{size:12},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:577,columnNumber:31},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:576,columnNumber:29},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:563,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:562,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("div",{className:"receipt-status",children:s.receipt?e.jsxDEV("span",{className:"receipt-yes",children:[e.jsxDEV(k,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:586,columnNumber:31},this),"Attached"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:585,columnNumber:29},this):e.jsxDEV("span",{className:"receipt-no",children:[e.jsxDEV(U,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:591,columnNumber:31},this),"Missing"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:590,columnNumber:29},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:583,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:582,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("div",{className:"action-menu",children:[e.jsxDEV("button",{className:"action-btn primary",type:"button",title:"View Details",children:e.jsxDEV(oe,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:600,columnNumber:29},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:599,columnNumber:27},this),e.jsxDEV("button",{className:"action-btn secondary",type:"button",title:"Edit",children:e.jsxDEV(me,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:603,columnNumber:29},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:602,columnNumber:27},this),e.jsxDEV("button",{className:"action-btn danger",type:"button",title:"Delete",children:e.jsxDEV(O,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:606,columnNumber:29},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:605,columnNumber:27},this),e.jsxDEV("button",{className:"action-btn more",type:"button",title:"More Actions",children:e.jsxDEV(ce,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:609,columnNumber:29},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:608,columnNumber:27},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:598,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:597,columnNumber:23},this)]},s.id,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:512,columnNumber:21},this)})},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:510,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:489,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:488,columnNumber:13},this):e.jsxDEV("div",{className:"empty-state enhanced-empty",children:[e.jsxDEV("div",{className:"empty-icon",children:e.jsxDEV(pe,{size:48,strokeWidth:1},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:621,columnNumber:17},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:620,columnNumber:15},this),e.jsxDEV("h3",{children:l?"No expenses found":"No expenses yet"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:623,columnNumber:15},this),e.jsxDEV("p",{children:l?"Try adjusting your search criteria or filters.":"Create your first expense to start tracking your business spending."},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:624,columnNumber:15},this),!l&&e.jsxDEV("button",{className:"primary-button large",type:"button",onClick:()=>N(!0),children:[e.jsxDEV(B,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:632,columnNumber:19},this)," Create First Expense"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:631,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:619,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:409,columnNumber:9},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:378,columnNumber:7},this),R&&e.jsxDEV(ie,{onClose:()=>N(!1),onAdd:Q,loading:X,feedback:I,employees:_,categories:q,projects:$,countryCode:j},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:641,columnNumber:9},this),e.jsxDEV("style",{jsx:!0,children:`
        /* Enhanced Expenses Page Styles */
        .expense-stats-bar {
          display: flex;
          align-items: center;
          gap: 24px;
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 16px 24px;
          margin-bottom: 20px;
        }

        .stat-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          min-width: 80px;
        }

        .stat-item.approved .stat-number { color: #10b981; }
        .stat-item.pending .stat-number { color: #f59e0b; }
        .stat-item.rejected .stat-number { color: #ef4444; }
        .stat-item.paid .stat-number { color: #06b6d4; }
        .stat-item.total-amount .stat-number { color: var(--accent); }

        .stat-number {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text);
          margin-bottom: 2px;
        }

        .stat-label {
          font-size: 0.8rem;
          color: var(--muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .stat-separator {
          width: 1px;
          height: 40px;
          background: var(--border);
        }

        /* Enhanced Table */
        .enhanced-table {
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .table-card-header {
          background: var(--surface1);
          border-bottom: 1px solid var(--border);
          padding: 20px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
        }

        .table-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .table-card-title {
          font-size: 1.1rem;
          font-weight: 600;
          color: var(--text);
        }

        .table-card-count {
          background: var(--accent);
          color: white;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .table-header-actions {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .filter-group {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .filter-select {
          padding: 6px 12px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: var(--surface1);
          color: var(--text);
          font-size: 0.875rem;
          min-width: 120px;
        }

        .filter-select:focus {
          outline: none;
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .enhanced-search {
          position: relative;
          min-width: 280px;
        }

        .enhanced-search .search-icon {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--muted);
        }

        .enhanced-search .search-input {
          padding: 8px 16px 8px 40px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface1);
          color: var(--text);
          font-size: 0.875rem;
          width: 100%;
        }

        .enhanced-search .search-input:focus {
          outline: none;
          border-color: var(--accent);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .loading-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 60px 20px;
          color: var(--muted);
          gap: 16px;
        }

        .loading-spinner {
          width: 32px;
          height: 32px;
          border: 3px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* Enhanced Table Styles */
        .enhanced-scroll {
          background: var(--surface1);
        }

        .expenses-table {
          width: 100%;
          border-collapse: collapse;
        }

        .expenses-table th,
        .expenses-table td {
          padding: 12px 16px;
          text-align: left;
          border-bottom: 1px solid var(--border);
        }

        .expenses-table th {
          background: var(--surface2);
          font-weight: 600;
          color: var(--text);
          font-size: 0.875rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .expenses-table tbody tr {
          transition: all 0.2s ease;
        }

        .expenses-table tbody tr:hover {
          background: var(--surface2);
        }

        .expenses-table tbody tr.selected {
          background: rgba(99, 102, 241, 0.05);
          border-left: 3px solid var(--accent);
        }

        .checkbox-col {
          width: 40px;
          text-align: center;
        }

        .checkbox-col input[type="checkbox"] {
          width: 16px;
          height: 16px;
          accent-color: var(--accent);
        }

        /* Enhanced Cell Styles */
        .expense-number {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .expense-id {
          font-weight: 600;
          color: var(--text);
        }

        .expense-tags {
          display: flex;
          gap: 4px;
          flex-wrap: wrap;
        }

        .expense-tag {
          background: var(--surface3);
          color: var(--muted);
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 500;
        }

        .expense-description {
          display: flex;
          flex-direction: column;
          gap: 2px;
          max-width: 200px;
        }

        .desc-text {
          font-weight: 500;
          color: var(--text);
        }

        .desc-method {
          font-size: 0.8rem;
          color: var(--muted);
        }

        .employee-info {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .employee-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--accent);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .employee-name {
          font-weight: 500;
          color: var(--text);
        }

        .category-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          background: var(--surface3);
          border-radius: 6px;
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--text);
          max-width: fit-content;
        }

        .date-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .expense-date {
          font-weight: 500;
          color: var(--text);
        }

        .submitted-date {
          font-size: 0.8rem;
          color: var(--muted);
        }

        .expense-amount {
          font-weight: 700;
          color: var(--text);
          font-size: 0.95rem;
        }

        .status-container {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .status-badge.enhanced {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 500;
          min-width: fit-content;
        }

        .rejection-reason {
          color: #ef4444;
          cursor: help;
        }

        .receipt-status {
          display: flex;
          align-items: center;
        }

        .receipt-yes {
          display: flex;
          align-items: center;
          gap: 4px;
          color: #10b981;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .receipt-no {
          display: flex;
          align-items: center;
          gap: 4px;
          color: #ef4444;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .action-menu {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .action-btn {
          width: 28px;
          height: 28px;
          border-radius: 6px;
          border: none;
          background: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .action-btn.primary {
          background: rgba(99, 102, 241, 0.1);
          color: var(--accent);
        }

        .action-btn.secondary {
          background: rgba(107, 114, 128, 0.1);
          color: var(--muted);
        }

        .action-btn.danger {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
        }

        .action-btn.more {
          background: var(--surface3);
          color: var(--muted);
        }

        .action-btn:hover {
          transform: scale(1.1);
        }

        /* Enhanced Empty State */
        .enhanced-empty {
          padding: 80px 40px;
          text-align: center;
          background: var(--surface1);
        }

        .empty-icon {
          color: var(--muted);
          margin-bottom: 24px;
        }

        .enhanced-empty h3 {
          margin: 0 0 12px;
          font-size: 1.5rem;
          font-weight: 600;
          color: var(--text);
        }

        .enhanced-empty p {
          margin: 0 0 32px;
          color: var(--muted);
          font-size: 1rem;
          line-height: 1.6;
          max-width: 400px;
          margin-left: auto;
          margin-right: auto;
        }

        .primary-button.large {
          padding: 12px 24px;
          font-size: 1rem;
        }

        /* Responsive Design */
        @media (max-width: 1200px) {
          .filter-group {
            flex-wrap: wrap;
          }
          
          .enhanced-search {
            min-width: 220px;
          }
        }

        @media (max-width: 768px) {
          .expense-stats-bar {
            flex-wrap: wrap;
            justify-content: center;
            gap: 16px;
          }

          .table-card-header {
            flex-direction: column;
            align-items: stretch;
          }

          .table-header-actions {
            flex-direction: column;
            align-items: stretch;
          }

          .filter-group {
            grid-template-columns: repeat(2, 1fr);
            display: grid;
            gap: 8px;
          }

          .enhanced-search {
            min-width: auto;
          }

          .expenses-table {
            font-size: 0.875rem;
          }

          .expenses-table th,
          .expenses-table td {
            padding: 8px 12px;
          }

          .expense-description,
          .date-info {
            max-width: 150px;
          }
        }
      `},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:653,columnNumber:7},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpensesPage.jsx",lineNumber:345,columnNumber:5},this)}export{Se as default};
