import{J as z,j as e}from"./index-7pEpdR7R.js";import{r as i,N as T,a8 as g,Y as v,K as L,_ as R,j as E,a4 as M,l as f,q as W,a5 as I,F}from"./vendor-icons-E6CzY3x3.js";import{R as k,A as J,X as Y,Y as K,T as S,d as $,e as q,P as G,a as X,C as Q}from"./vendor-recharts-DmNUUKF3.js";import"./vendor-pdf-DvlTkYrV.js";import"./vendor-supabase-D2gm834s.js";function ne({onMenuToggle:D,companyId:d}){const[j,V]=i.useState(null),[C,p]=i.useState(!0),[u,A]=i.useState("month"),[o,l]=i.useState(!1),{lastExpenseEvent:N,isConnected:P}=z(d,()=>{l(!0),m()}),m=async()=>{try{V({summary:{totalExpenses:245e3,pendingApprovals:12,thisMonth:45e3,lastMonth:38e3,avgPerEmployee:8500,topCategory:"Travel",approvedThisWeek:8,rejectedThisWeek:2,totalEmployees:24,avgProcessingTime:"2.3 days"},monthlyTrend:[{month:"Sep",amount:32e3,expenses:45},{month:"Oct",amount:35e3,expenses:52},{month:"Nov",amount:42e3,expenses:61},{month:"Dec",amount:38e3,expenses:48},{month:"Jan",amount:45e3,expenses:67}],weeklyTrend:[{day:"Mon",amount:8500},{day:"Tue",amount:12300},{day:"Wed",amount:9800},{day:"Thu",amount:15600},{day:"Fri",amount:11200},{day:"Sat",amount:3400},{day:"Sun",amount:2100}],categoryBreakdown:[{name:"Travel",value:85e3,percentage:35,color:"#6366f1"},{name:"Equipment",value:72e3,percentage:29,color:"#0ea5e9"},{name:"Meals",value:48e3,percentage:20,color:"#10b981"},{name:"Software",value:25e3,percentage:10,color:"#f59e0b"},{name:"Others",value:15e3,percentage:6,color:"#ef4444"}],statusBreakdown:[{status:"Approved",count:156,percentage:65},{status:"Pending",count:45,percentage:19},{status:"Rejected",count:24,percentage:10},{status:"Draft",count:15,percentage:6}],recentExpenses:[{id:1,description:"Flight booking",employee:"John Doe",amount:12500,status:"Approved",date:"2024-01-20",category:"Travel"},{id:2,description:"New laptop",employee:"Jane Smith",amount:75e3,status:"Pending",date:"2024-01-19",category:"Equipment"},{id:3,description:"Office supplies",employee:"Mike Johnson",amount:3200,status:"Approved",date:"2024-01-19",category:"Office"},{id:4,description:"Client dinner",employee:"Sarah Wilson",amount:4500,status:"Pending",date:"2024-01-18",category:"Meals"},{id:5,description:"Software license",employee:"David Lee",amount:8900,status:"Approved",date:"2024-01-18",category:"Software"}],topSpenders:[{employee:"Jane Smith",amount:125e3,expenses:18},{employee:"John Doe",amount:89500,expenses:24},{employee:"Mike Johnson",amount:76200,expenses:15},{employee:"Sarah Wilson",amount:68900,expenses:21}]}),p(!1),setTimeout(()=>l(!1),500)}catch(s){console.error("Failed to load dashboard:",s),p(!1),l(!1)}};if(i.useEffect(()=>{m()},[d,u]),C)return e.jsxDEV(e.Fragment,{children:[e.jsxDEV("div",{className:"topbar",children:e.jsxDEV("div",{style:{display:"flex",alignItems:"center",gap:10,flex:1,minWidth:0},children:[e.jsxDEV("button",{className:"mobile-menu-btn",type:"button",onClick:D,"aria-label":"Open menu",children:e.jsxDEV("div",{style:{width:18,height:18,display:"flex",alignItems:"center",justifyContent:"center"},children:"☰"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:102,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:101,columnNumber:13},this),e.jsxDEV("div",{className:"topbar-left-block",children:[e.jsxDEV("div",{className:"topbar-title",children:"Expense Dashboard"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:105,columnNumber:15},this),e.jsxDEV("div",{className:"topbar-subtitle",children:"Loading..."},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:106,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:104,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:100,columnNumber:11},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:99,columnNumber:9},this),e.jsxDEV("div",{className:"page-body",children:e.jsxDEV("div",{className:"dashboard-skeleton",children:[e.jsxDEV("div",{className:"stats-grid",children:[1,2,3,4].map(s=>e.jsxDEV("div",{className:"stat-card skeleton-card",children:[e.jsxDEV("div",{className:"skeleton-line",style:{width:"60%",height:"14px"}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:115,columnNumber:19},this),e.jsxDEV("div",{className:"skeleton-line",style:{width:"80%",height:"24px",marginTop:"8px"}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:116,columnNumber:19},this),e.jsxDEV("div",{className:"skeleton-line",style:{width:"50%",height:"12px",marginTop:"6px"}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:117,columnNumber:19},this)]},s,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:114,columnNumber:17},this))},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:112,columnNumber:13},this),e.jsxDEV("div",{className:"dashboard-charts-grid",style:{marginTop:"24px"},children:[1,2,3].map(s=>e.jsxDEV("div",{className:"chart-card skeleton-card",style:{gridColumn:s===1?"span 2":void 0},children:[e.jsxDEV("div",{className:"skeleton-line",style:{width:"40%",height:"16px"}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:124,columnNumber:19},this),e.jsxDEV("div",{className:"skeleton-line",style:{width:"100%",height:"180px",marginTop:"16px"}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:125,columnNumber:19},this)]},s,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:123,columnNumber:17},this))},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:121,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:111,columnNumber:11},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:110,columnNumber:9},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:98,columnNumber:7},this);const{summary:a,monthlyTrend:O,weeklyTrend:_,categoryBreakdown:c,statusBreakdown:B,recentExpenses:U,topSpenders:H}=j,t=a.thisMonth-a.lastMonth,y=(t/a.lastMonth*100).toFixed(1),w=(a.approvedThisWeek/(a.approvedThisWeek+a.rejectedThisWeek)*100).toFixed(0);return e.jsxDEV(e.Fragment,{children:[e.jsxDEV("div",{className:"topbar",children:[e.jsxDEV("div",{style:{display:"flex",alignItems:"center",gap:10,flex:1,minWidth:0},children:[e.jsxDEV("button",{className:"mobile-menu-btn",type:"button",onClick:D,"aria-label":"Open menu",children:e.jsxDEV("div",{style:{width:18,height:18,display:"flex",alignItems:"center",justifyContent:"center"},children:"☰"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:145,columnNumber:13},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:144,columnNumber:11},this),e.jsxDEV("div",{className:"topbar-left-block",children:[e.jsxDEV("div",{className:"topbar-title",style:{display:"flex",alignItems:"center",gap:"8px"},children:["Expense Dashboard",P&&e.jsxDEV("div",{className:"live-indicator",children:[e.jsxDEV("div",{className:"live-dot"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:152,columnNumber:19},this),e.jsxDEV("span",{children:"Live"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:153,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:151,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:148,columnNumber:13},this),e.jsxDEV("div",{className:"topbar-subtitle",children:["Overview of company expenses",N&&e.jsxDEV("span",{style:{marginLeft:"8px",color:"var(--accent)"},children:["• Last update: ",N.type]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:160,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:157,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:147,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:143,columnNumber:9},this),e.jsxDEV("div",{style:{display:"flex",alignItems:"center",gap:10},children:[e.jsxDEV("button",{className:"secondary-button",type:"button",onClick:m,disabled:o,children:[e.jsxDEV(T,{size:15,className:o?"spinning":""},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:174,columnNumber:13},this),o?"Refreshing...":"Refresh"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:168,columnNumber:11},this),e.jsxDEV("select",{className:"search-input dashboard-toolbar-select",value:u,onChange:s=>A(s.target.value),children:[e.jsxDEV("option",{value:"week",children:"This Week"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:182,columnNumber:13},this),e.jsxDEV("option",{value:"month",children:"This Month"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:183,columnNumber:13},this),e.jsxDEV("option",{value:"quarter",children:"This Quarter"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:184,columnNumber:13},this),e.jsxDEV("option",{value:"year",children:"This Year"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:185,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:177,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:167,columnNumber:9},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:142,columnNumber:7},this),e.jsxDEV("div",{className:"page-body",children:[e.jsxDEV("div",{className:"stats-grid enhanced-stats",children:[e.jsxDEV("div",{className:"stat-card total-card",children:[e.jsxDEV("div",{className:"stat-card-icon",children:e.jsxDEV(g,{size:24},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:195,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:194,columnNumber:13},this),e.jsxDEV("div",{className:"stat-card-content",children:[e.jsxDEV("div",{className:"stat-label",children:"Total Expenses"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:198,columnNumber:15},this),e.jsxDEV("div",{className:"stat-value",children:["₹",a.totalExpenses.toLocaleString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:199,columnNumber:15},this),e.jsxDEV("div",{className:"stat-change positive",children:[e.jsxDEV(v,{size:12},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:201,columnNumber:17},this),e.jsxDEV("span",{children:"+15% from last period"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:202,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:200,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:197,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:193,columnNumber:11},this),e.jsxDEV("div",{className:"stat-card month-card",children:[e.jsxDEV("div",{className:"stat-card-icon",children:e.jsxDEV(L,{size:24},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:209,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:208,columnNumber:13},this),e.jsxDEV("div",{className:"stat-card-content",children:[e.jsxDEV("div",{className:"stat-label",children:"This Month"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:212,columnNumber:15},this),e.jsxDEV("div",{className:"stat-value",children:["₹",a.thisMonth.toLocaleString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:213,columnNumber:15},this),e.jsxDEV("div",{className:`stat-change ${t>=0?"positive":"negative"}`,children:[t>=0?e.jsxDEV(v,{size:12},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:215,columnNumber:37},this):e.jsxDEV(R,{size:12},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:215,columnNumber:64},this),e.jsxDEV("span",{children:[t>=0?"+":"",y,"% from last month"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:216,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:214,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:211,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:207,columnNumber:11},this),e.jsxDEV("div",{className:"stat-card pending-card",children:[e.jsxDEV("div",{className:"stat-card-icon",children:e.jsxDEV(E,{size:24},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:223,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:222,columnNumber:13},this),e.jsxDEV("div",{className:"stat-card-content",children:[e.jsxDEV("div",{className:"stat-label",children:"Pending Approvals"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:226,columnNumber:15},this),e.jsxDEV("div",{className:"stat-value",children:a.pendingApprovals},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:227,columnNumber:15},this),e.jsxDEV("div",{className:"stat-meta",children:e.jsxDEV("span",{children:[a.avgProcessingTime," avg. processing"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:229,columnNumber:17},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:228,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:225,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:221,columnNumber:11},this),e.jsxDEV("div",{className:"stat-card avg-card",children:[e.jsxDEV("div",{className:"stat-card-icon",children:e.jsxDEV(M,{size:24},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:236,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:235,columnNumber:13},this),e.jsxDEV("div",{className:"stat-card-content",children:[e.jsxDEV("div",{className:"stat-label",children:"Avg per Employee"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:239,columnNumber:15},this),e.jsxDEV("div",{className:"stat-value",children:["₹",a.avgPerEmployee.toLocaleString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:240,columnNumber:15},this),e.jsxDEV("div",{className:"stat-meta",children:e.jsxDEV("span",{children:[a.totalEmployees," employees"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:242,columnNumber:17},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:241,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:238,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:234,columnNumber:11},this),e.jsxDEV("div",{className:"mini-stat-card approved-mini",children:[e.jsxDEV("div",{className:"mini-stat-icon",children:e.jsxDEV(f,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:250,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:249,columnNumber:13},this),e.jsxDEV("div",{className:"mini-stat-content",children:[e.jsxDEV("div",{className:"mini-stat-value",children:[w,"%"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:253,columnNumber:15},this),e.jsxDEV("div",{className:"mini-stat-label",children:"Approval Rate"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:254,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:252,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:248,columnNumber:11},this),e.jsxDEV("div",{className:"mini-stat-card category-mini",children:[e.jsxDEV("div",{className:"mini-stat-icon",children:e.jsxDEV(W,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:260,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:259,columnNumber:13},this),e.jsxDEV("div",{className:"mini-stat-content",children:[e.jsxDEV("div",{className:"mini-stat-value",children:a.topCategory},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:263,columnNumber:15},this),e.jsxDEV("div",{className:"mini-stat-label",children:"Top Category"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:264,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:262,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:258,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:192,columnNumber:9},this),e.jsxDEV("div",{className:"dashboard-charts-grid enhanced-charts",children:[e.jsxDEV("div",{className:"chart-card trend-chart",style:{gridColumn:"span 2"},children:[e.jsxDEV("div",{className:"chart-card-header",children:[e.jsxDEV("div",{children:[e.jsxDEV("div",{className:"chart-card-title",children:"Expense Trends"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:275,columnNumber:17},this),e.jsxDEV("div",{className:"chart-card-sub",children:"Monthly breakdown with expense count"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:276,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:274,columnNumber:15},this),e.jsxDEV("div",{className:"chart-toggle",children:[e.jsxDEV("button",{className:"chart-toggle-btn active",children:"Monthly"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:279,columnNumber:17},this),e.jsxDEV("button",{className:"chart-toggle-btn",children:"Weekly"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:280,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:278,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:273,columnNumber:13},this),e.jsxDEV("div",{className:"chart-container",children:e.jsxDEV(k,{width:"100%",height:240,children:e.jsxDEV(J,{data:O,margin:{top:10,right:30,left:20,bottom:5},children:[e.jsxDEV("defs",{children:e.jsxDEV("linearGradient",{id:"amountGradient",x1:"0",y1:"0",x2:"0",y2:"1",children:[e.jsxDEV("stop",{offset:"5%",stopColor:"#6366f1",stopOpacity:.3},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:288,columnNumber:23},this),e.jsxDEV("stop",{offset:"95%",stopColor:"#6366f1",stopOpacity:0},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:289,columnNumber:23},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:287,columnNumber:21},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:286,columnNumber:19},this),e.jsxDEV(Y,{dataKey:"month",tick:{fontSize:12,fill:"var(--muted)"},axisLine:!1,tickLine:!1},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:292,columnNumber:19},this),e.jsxDEV(K,{tick:{fontSize:12,fill:"var(--muted)"},axisLine:!1,tickLine:!1},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:298,columnNumber:19},this),e.jsxDEV(S,{content:({active:s,payload:r,label:n})=>{var x,h,b;return!s||!(r!=null&&r.length)?null:e.jsxDEV("div",{className:"custom-tooltip",children:[e.jsxDEV("div",{className:"tooltip-label",children:n},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:308,columnNumber:27},this),e.jsxDEV("div",{className:"tooltip-values",children:[e.jsxDEV("div",{className:"tooltip-value",children:[e.jsxDEV("span",{className:"tooltip-dot",style:{background:"#6366f1"}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:311,columnNumber:31},this),e.jsxDEV("span",{children:["Amount: ₹",(h=(x=r[0])==null?void 0:x.value)==null?void 0:h.toLocaleString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:312,columnNumber:31},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:310,columnNumber:29},this),e.jsxDEV("div",{className:"tooltip-value",children:[e.jsxDEV("span",{className:"tooltip-dot",style:{background:"#0ea5e9"}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:315,columnNumber:31},this),e.jsxDEV("span",{children:["Expenses: ",(b=r[1])==null?void 0:b.value]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:316,columnNumber:31},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:314,columnNumber:29},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:309,columnNumber:27},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:307,columnNumber:25},this)}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:303,columnNumber:19},this),e.jsxDEV($,{type:"monotone",dataKey:"amount",stroke:"#6366f1",strokeWidth:3,fill:"url(#amountGradient)"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:323,columnNumber:19},this),e.jsxDEV(q,{type:"monotone",dataKey:"expenses",stroke:"#0ea5e9",strokeWidth:2,dot:{fill:"#0ea5e9",strokeWidth:2,r:4}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:330,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:285,columnNumber:17},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:284,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:283,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:272,columnNumber:11},this),e.jsxDEV("div",{className:"chart-card category-chart",children:[e.jsxDEV("div",{className:"chart-card-header",children:e.jsxDEV("div",{children:[e.jsxDEV("div",{className:"chart-card-title",children:"Category Breakdown"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:346,columnNumber:17},this),e.jsxDEV("div",{className:"chart-card-sub",children:"By expense amount"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:347,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:345,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:344,columnNumber:13},this),e.jsxDEV("div",{className:"chart-container",children:[e.jsxDEV(k,{width:"100%",height:200,children:e.jsxDEV(G,{children:[e.jsxDEV(X,{data:c,cx:"50%",cy:"50%",innerRadius:45,outerRadius:85,paddingAngle:3,dataKey:"value",children:c.map((s,r)=>e.jsxDEV(Q,{fill:s.color},`cell-${r}`,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:363,columnNumber:23},this))},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:353,columnNumber:19},this),e.jsxDEV(S,{content:({active:s,payload:r})=>{if(!s||!(r!=null&&r.length))return null;const n=r[0].payload;return e.jsxDEV("div",{className:"custom-tooltip",children:[e.jsxDEV("div",{className:"tooltip-label",children:n.name},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:372,columnNumber:27},this),e.jsxDEV("div",{className:"tooltip-values",children:[e.jsxDEV("div",{className:"tooltip-value",children:e.jsxDEV("span",{children:["Amount: ₹",n.value.toLocaleString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:375,columnNumber:31},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:374,columnNumber:29},this),e.jsxDEV("div",{className:"tooltip-value",children:e.jsxDEV("span",{children:[n.percentage,"% of total"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:378,columnNumber:31},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:377,columnNumber:29},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:373,columnNumber:27},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:371,columnNumber:25},this)}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:366,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:352,columnNumber:17},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:351,columnNumber:15},this),e.jsxDEV("div",{className:"category-legend",children:c.map((s,r)=>e.jsxDEV("div",{className:"legend-item",children:[e.jsxDEV("span",{className:"legend-color",style:{background:s.color}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:390,columnNumber:21},this),e.jsxDEV("span",{className:"legend-label",children:s.name},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:391,columnNumber:21},this),e.jsxDEV("span",{className:"legend-value",children:[s.percentage,"%"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:392,columnNumber:21},this)]},r,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:389,columnNumber:19},this))},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:387,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:350,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:343,columnNumber:11},this),e.jsxDEV("div",{className:"chart-card status-chart",children:[e.jsxDEV("div",{className:"chart-card-header",children:e.jsxDEV("div",{children:[e.jsxDEV("div",{className:"chart-card-title",children:"Status Distribution"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:403,columnNumber:17},this),e.jsxDEV("div",{className:"chart-card-sub",children:"Current expense status"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:404,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:402,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:401,columnNumber:13},this),e.jsxDEV("div",{className:"status-grid",children:B.map((s,r)=>e.jsxDEV("div",{className:"status-item",children:[e.jsxDEV("div",{className:"status-header",children:[e.jsxDEV("span",{className:`status-icon ${s.status.toLowerCase()}`,children:[s.status==="Approved"&&e.jsxDEV(f,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:412,columnNumber:56},this),s.status==="Pending"&&e.jsxDEV(E,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:413,columnNumber:55},this),s.status==="Rejected"&&e.jsxDEV(I,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:414,columnNumber:56},this),s.status==="Draft"&&e.jsxDEV(F,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:415,columnNumber:53},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:411,columnNumber:21},this),e.jsxDEV("span",{className:"status-count",children:s.count},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:417,columnNumber:21},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:410,columnNumber:19},this),e.jsxDEV("div",{className:"status-label",children:s.status},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:419,columnNumber:19},this),e.jsxDEV("div",{className:"status-bar",children:e.jsxDEV("div",{className:"status-bar-fill",style:{width:`${s.percentage}%`}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:421,columnNumber:21},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:420,columnNumber:19},this)]},r,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:409,columnNumber:17},this))},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:407,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:400,columnNumber:11},this),e.jsxDEV("div",{className:"chart-card recent-expenses",children:[e.jsxDEV("div",{className:"chart-card-header",children:[e.jsxDEV("div",{children:[e.jsxDEV("div",{className:"chart-card-title",children:"Recent Expenses"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:435,columnNumber:17},this),e.jsxDEV("div",{className:"chart-card-sub",children:"Latest submissions"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:436,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:434,columnNumber:15},this),e.jsxDEV("button",{className:"chart-action",children:"View All"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:438,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:433,columnNumber:13},this),e.jsxDEV("div",{className:"recent-expenses-list",children:U.map(s=>e.jsxDEV("div",{className:"recent-expense-item",children:[e.jsxDEV("div",{className:"expense-avatar",children:e.jsxDEV(g,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:444,columnNumber:21},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:443,columnNumber:19},this),e.jsxDEV("div",{className:"expense-details",children:[e.jsxDEV("div",{className:"expense-title",children:s.description},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:447,columnNumber:21},this),e.jsxDEV("div",{className:"expense-meta",children:[e.jsxDEV("span",{className:"expense-employee",children:s.employee},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:449,columnNumber:23},this),e.jsxDEV("span",{className:"expense-separator",children:"•"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:450,columnNumber:23},this),e.jsxDEV("span",{className:"expense-category",children:s.category},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:451,columnNumber:23},this),e.jsxDEV("span",{className:"expense-separator",children:"•"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:452,columnNumber:23},this),e.jsxDEV("span",{className:"expense-date",children:new Date(s.date).toLocaleDateString("en-IN")},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:453,columnNumber:23},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:448,columnNumber:21},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:446,columnNumber:19},this),e.jsxDEV("div",{className:"expense-amount",children:["₹",s.amount.toLocaleString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:456,columnNumber:19},this),e.jsxDEV("span",{className:`expense-status ${s.status.toLowerCase()}`,children:s.status},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:459,columnNumber:19},this)]},s.id,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:442,columnNumber:17},this))},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:440,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:432,columnNumber:11},this),e.jsxDEV("div",{className:"chart-card top-spenders",children:[e.jsxDEV("div",{className:"chart-card-header",children:e.jsxDEV("div",{children:[e.jsxDEV("div",{className:"chart-card-title",children:"Top Spenders"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:471,columnNumber:17},this),e.jsxDEV("div",{className:"chart-card-sub",children:"This month"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:472,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:470,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:469,columnNumber:13},this),e.jsxDEV("div",{className:"spenders-list",children:H.map((s,r)=>e.jsxDEV("div",{className:"spender-item",children:[e.jsxDEV("div",{className:"spender-rank",children:["#",r+1]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:478,columnNumber:19},this),e.jsxDEV("div",{className:"spender-info",children:[e.jsxDEV("div",{className:"spender-name",children:s.employee},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:480,columnNumber:21},this),e.jsxDEV("div",{className:"spender-count",children:[s.expenses," expenses"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:481,columnNumber:21},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:479,columnNumber:19},this),e.jsxDEV("div",{className:"spender-amount",children:["₹",s.amount.toLocaleString("en-IN")]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:483,columnNumber:19},this)]},r,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:477,columnNumber:17},this))},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:475,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:468,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:270,columnNumber:9},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:190,columnNumber:7},this),e.jsxDEV("style",{jsx:!0,children:`
        /* Enhanced Dashboard Styles */
        .live-indicator {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.75rem;
          color: var(--accent);
          background: rgba(99, 102, 241, 0.1);
          padding: 2px 6px;
          border-radius: 12px;
        }

        .live-dot {
          width: 6px;
          height: 6px;
          background: var(--accent);
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }

        .spinning {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .dashboard-skeleton .skeleton-card {
          position: relative;
          overflow: hidden;
        }

        .skeleton-line {
          background: linear-gradient(90deg, var(--surface2) 25%, var(--surface3) 50%, var(--surface2) 75%);
          background-size: 200% 100%;
          animation: loading 1.5s infinite;
          border-radius: 4px;
        }

        @keyframes loading {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* Enhanced Stats Grid */
        .enhanced-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr) repeat(2, 120px);
          gap: 16px;
          margin-bottom: 24px;
        }

        .stat-card {
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 20px;
          display: flex;
          align-items: center;
          gap: 16px;
          transition: all 0.2s ease;
          position: relative;
          overflow: hidden;
        }

        .stat-card:hover {
          border-color: var(--accent);
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.15);
          transform: translateY(-2px);
        }

        .stat-card-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: white;
        }

        .total-card .stat-card-icon { background: linear-gradient(135deg, #6366f1, #8b5cf6); }
        .month-card .stat-card-icon { background: linear-gradient(135deg, #10b981, #059669); }
        .pending-card .stat-card-icon { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .avg-card .stat-card-icon { background: linear-gradient(135deg, #8b5cf6, #a855f7); }

        .stat-card-content {
          flex: 1;
          min-width: 0;
        }

        .stat-label {
          font-size: 0.875rem;
          color: var(--muted);
          margin-bottom: 4px;
        }

        .stat-value {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text);
          margin-bottom: 4px;
        }

        .stat-change {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.8rem;
          font-weight: 500;
        }

        .stat-change.positive { color: #10b981; }
        .stat-change.negative { color: #ef4444; }

        .stat-meta {
          font-size: 0.8rem;
          color: var(--muted);
        }

        /* Mini Stats */
        .mini-stat-card {
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          transition: all 0.2s ease;
        }

        .mini-stat-card:hover {
          border-color: var(--accent);
          transform: translateY(-1px);
        }

        .mini-stat-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 8px;
          color: white;
        }

        .approved-mini .mini-stat-icon { background: #10b981; }
        .category-mini .mini-stat-icon { background: #6366f1; }

        .mini-stat-value {
          font-size: 1rem;
          font-weight: 700;
          color: var(--text);
          margin-bottom: 2px;
        }

        .mini-stat-label {
          font-size: 0.75rem;
          color: var(--muted);
        }

        /* Enhanced Charts */
        .enhanced-charts {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .chart-card {
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 12px;
          overflow: hidden;
          transition: all 0.2s ease;
        }

        .chart-card:hover {
          border-color: var(--accent);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .trend-chart { grid-column: span 2; }
        .category-chart { grid-row: span 2; }

        .chart-card-header {
          padding: 20px 20px 0;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }

        .chart-card-title {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text);
          margin-bottom: 2px;
        }

        .chart-card-sub {
          font-size: 0.8rem;
          color: var(--muted);
        }

        .chart-toggle {
          display: flex;
          background: var(--surface2);
          border-radius: 6px;
          overflow: hidden;
        }

        .chart-toggle-btn {
          padding: 6px 12px;
          font-size: 0.8rem;
          background: none;
          border: none;
          color: var(--muted);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .chart-toggle-btn.active {
          background: var(--accent);
          color: white;
        }

        .chart-action {
          font-size: 0.8rem;
          color: var(--accent);
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 4px;
        }

        .chart-action:hover {
          background: rgba(99, 102, 241, 0.1);
        }

        .chart-container {
          padding: 20px;
        }

        .custom-tooltip {
          background: var(--surface1);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 12px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .tooltip-label {
          font-weight: 600;
          margin-bottom: 6px;
        }

        .tooltip-values {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .tooltip-value {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.875rem;
        }

        .tooltip-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .category-legend {
          margin-top: 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .legend-color {
          width: 12px;
          height: 12px;
          border-radius: 2px;
        }

        .legend-label {
          flex: 1;
          font-size: 0.875rem;
          color: var(--text);
        }

        .legend-value {
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--muted);
        }

        /* Status Chart */
        .status-grid {
          padding: 20px;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }

        .status-item {
          text-align: center;
        }

        .status-header {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-bottom: 8px;
        }

        .status-icon {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .status-icon.approved { background: #10b981; }
        .status-icon.pending { background: #f59e0b; }
        .status-icon.rejected { background: #ef4444; }
        .status-icon.draft { background: #6b7280; }

        .status-count {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text);
        }

        .status-label {
          font-size: 0.875rem;
          color: var(--muted);
          margin-bottom: 8px;
        }

        .status-bar {
          width: 100%;
          height: 4px;
          background: var(--surface3);
          border-radius: 2px;
          overflow: hidden;
        }

        .status-bar-fill {
          height: 100%;
          background: var(--accent);
          border-radius: 2px;
          transition: width 0.3s ease;
        }

        /* Recent Expenses Enhanced */
        .recent-expenses-list {
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .recent-expense-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: var(--surface2);
          border-radius: 8px;
          border: 1px solid var(--border);
          transition: all 0.2s ease;
        }

        .recent-expense-item:hover {
          border-color: var(--accent);
          background: var(--surface1);
        }

        .expense-avatar {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: var(--accent);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .expense-details {
          flex: 1;
          min-width: 0;
        }

        .expense-title {
          font-weight: 500;
          color: var(--text);
          margin-bottom: 4px;
        }

        .expense-meta {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          color: var(--muted);
        }

        .expense-separator {
          color: var(--border);
        }

        .expense-amount {
          font-weight: 600;
          color: var(--text);
        }

        .expense-status {
          padding: 4px 8px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .expense-status.approved {
          background: #dcfce7;
          color: #16a34a;
        }

        .expense-status.pending {
          background: #fef9c3;
          color: #ca8a04;
        }

        .expense-status.rejected {
          background: #fee2e2;
          color: #dc2626;
        }

        /* Top Spenders */
        .spenders-list {
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .spender-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 0;
        }

        .spender-rank {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: var(--accent);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .spender-info {
          flex: 1;
        }

        .spender-name {
          font-weight: 500;
          color: var(--text);
          margin-bottom: 2px;
        }

        .spender-count {
          font-size: 0.8rem;
          color: var(--muted);
        }

        .spender-amount {
          font-weight: 600;
          color: var(--text);
        }

        @media (max-width: 1200px) {
          .enhanced-stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .enhanced-charts {
            grid-template-columns: 1fr;
          }

          .trend-chart,
          .category-chart {
            grid-column: span 1;
            grid-row: span 1;
          }
        }

        @media (max-width: 768px) {
          .enhanced-stats {
            grid-template-columns: 1fr;
          }

          .stat-card {
            padding: 16px;
          }

          .stat-card-icon {
            width: 40px;
            height: 40px;
          }

          .stat-value {
            font-size: 1.25rem;
          }
        }
      `},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:493,columnNumber:7},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/ExpenseDashboardPage.jsx",lineNumber:141,columnNumber:5},this)}export{ne as default};
