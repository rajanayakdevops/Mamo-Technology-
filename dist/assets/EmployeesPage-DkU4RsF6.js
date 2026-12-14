const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-7pEpdR7R.js","assets/vendor-icons-E6CzY3x3.js","assets/vendor-recharts-DmNUUKF3.js","assets/vendor-pdf-DvlTkYrV.js","assets/vendor-supabase-D2gm834s.js","assets/index-5xP4wFc7.css"])))=>i.map(i=>d[i]);
import{_ as P}from"./vendor-pdf-DvlTkYrV.js";import{j as e}from"./index-7pEpdR7R.js";import{r as a,X as _,aa as z,ai as L,E as T,f as F,aH as R,P as y,ac as I,aI as $,T as q,a4 as J}from"./vendor-icons-E6CzY3x3.js";import"./vendor-recharts-DmNUUKF3.js";import"./vendor-supabase-D2gm834s.js";function X({onClose:E,onAdd:t,loading:f=!1,feedback:m=""}){const[l,u]=a.useState({full_name:"",email:"",password:"",phone:"",department:"",designation:"",joining_date:"",status:"active",expense_role:"employee",employee_code:"",profile_image_url:""}),[i,b]=a.useState({}),[h,c]=a.useState(!1);function n(o){const{name:p,value:x}=o.target;u(D=>({...D,[p]:x})),i[p]&&b(D=>({...D,[p]:""}))}function v(){const o={};return l.full_name.trim()||(o.full_name="Full name is required"),l.email.trim()?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.email)||(o.email="Please enter a valid email address"):o.email="Email is required for login access",l.password.trim()?l.password.length<8&&(o.password="Password must be at least 8 characters"):o.password="Password is required",l.phone&&!/^[\d\s\-\+\(\)]{10,15}$/.test(l.phone.replace(/\s/g,""))&&(o.phone="Please enter a valid phone number"),b(o),Object.keys(o).length===0}function S(o){if(o.preventDefault(),!v())return;const p={...l,phone:l.phone||null,joining_date:l.joining_date||null};t(p)}return e.jsxDEV("div",{className:"modal-overlay",children:[e.jsxDEV("div",{className:"modal-container",children:[e.jsxDEV("div",{className:"modal-header",children:[e.jsxDEV("div",{children:[e.jsxDEV("p",{className:"eyebrow",children:"New Employee"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:76,columnNumber:13},this),e.jsxDEV("h2",{className:"modal-title",children:"Add Employee"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:77,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:75,columnNumber:11},this),e.jsxDEV("button",{className:"icon-button",type:"button",onClick:E,children:e.jsxDEV(_,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:80,columnNumber:13},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:79,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:74,columnNumber:9},this),e.jsxDEV("form",{onSubmit:S,className:"modal-form",children:[e.jsxDEV("div",{className:"form-section",children:[e.jsxDEV("h3",{className:"form-section-title",children:[e.jsxDEV(z,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:88,columnNumber:15},this),"Basic Information"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:87,columnNumber:13},this),e.jsxDEV("div",{className:"form-row",children:[e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{children:["Full Name ",e.jsxDEV("span",{className:"required",children:"*"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:94,columnNumber:33},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:94,columnNumber:17},this),e.jsxDEV("input",{type:"text",name:"full_name",value:l.full_name,onChange:n,placeholder:"Enter full name",className:i.full_name?"error":""},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:95,columnNumber:17},this),i.full_name&&e.jsxDEV("span",{className:"error-text",children:i.full_name},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:103,columnNumber:38},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:93,columnNumber:15},this),e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{children:"Employee Code"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:107,columnNumber:17},this),e.jsxDEV("input",{type:"text",name:"employee_code",value:l.employee_code,onChange:n,placeholder:"Auto-generated if empty"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:108,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:106,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:92,columnNumber:13},this),e.jsxDEV("div",{className:"form-row",children:[e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{children:["Email Address ",e.jsxDEV("span",{className:"required",children:"*"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:120,columnNumber:37},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:120,columnNumber:17},this),e.jsxDEV("input",{type:"email",name:"email",value:l.email,onChange:n,placeholder:"employee@company.com",className:i.email?"error":""},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:121,columnNumber:17},this),i.email&&e.jsxDEV("span",{className:"error-text",children:i.email},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:129,columnNumber:34},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:119,columnNumber:15},this),e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{children:"Phone Number"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:133,columnNumber:17},this),e.jsxDEV("input",{type:"tel",name:"phone",value:l.phone,onChange:n,placeholder:"+91 98765 43210",className:i.phone?"error":""},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:134,columnNumber:17},this),i.phone&&e.jsxDEV("span",{className:"error-text",children:i.phone},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:142,columnNumber:34},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:132,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:118,columnNumber:13},this),e.jsxDEV("div",{className:"form-row",children:e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{style:{display:"flex",alignItems:"center",gap:5},children:[e.jsxDEV(L,{size:13},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:150,columnNumber:19},this)," Login Password ",e.jsxDEV("span",{className:"required",children:"*"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:150,columnNumber:53},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:149,columnNumber:17},this),e.jsxDEV("div",{style:{position:"relative"},children:[e.jsxDEV("input",{type:h?"text":"password",name:"password",value:l.password,onChange:n,placeholder:"Min. 8 characters",className:i.password?"error":"",style:{paddingRight:40}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:153,columnNumber:19},this),e.jsxDEV("button",{type:"button",onClick:()=>c(o=>!o),style:{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"var(--muted)",display:"flex",alignItems:"center"},tabIndex:-1,children:h?e.jsxDEV(T,{size:15},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:168,columnNumber:37},this):e.jsxDEV(F,{size:15},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:168,columnNumber:60},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:162,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:152,columnNumber:17},this),i.password?e.jsxDEV("span",{className:"error-text",children:i.password},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:172,columnNumber:21},this):e.jsxDEV("span",{style:{fontSize:"0.72rem",color:"var(--muted)",marginTop:2},children:"The employee will use this to log in"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:173,columnNumber:21},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:148,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:147,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:86,columnNumber:11},this),e.jsxDEV("div",{className:"form-section",children:[e.jsxDEV("h3",{className:"form-section-title",children:[e.jsxDEV(R,{size:16},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:182,columnNumber:15},this),"Work Information"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:181,columnNumber:13},this),e.jsxDEV("div",{className:"form-row",children:[e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{children:"Department"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:188,columnNumber:17},this),e.jsxDEV("select",{name:"department",value:l.department,onChange:n,children:[e.jsxDEV("option",{value:"",children:"Select Department"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:190,columnNumber:19},this),e.jsxDEV("option",{value:"Engineering",children:"Engineering"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:191,columnNumber:19},this),e.jsxDEV("option",{value:"Sales",children:"Sales"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:192,columnNumber:19},this),e.jsxDEV("option",{value:"Marketing",children:"Marketing"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:193,columnNumber:19},this),e.jsxDEV("option",{value:"HR",children:"Human Resources"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:194,columnNumber:19},this),e.jsxDEV("option",{value:"Finance",children:"Finance"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:195,columnNumber:19},this),e.jsxDEV("option",{value:"Operations",children:"Operations"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:196,columnNumber:19},this),e.jsxDEV("option",{value:"Support",children:"Support"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:197,columnNumber:19},this),e.jsxDEV("option",{value:"Other",children:"Other"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:198,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:189,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:187,columnNumber:15},this),e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{children:"Designation"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:203,columnNumber:17},this),e.jsxDEV("input",{type:"text",name:"designation",value:l.designation,onChange:n,placeholder:"Software Engineer, Manager, etc."},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:204,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:202,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:186,columnNumber:13},this),e.jsxDEV("div",{className:"form-row",children:[e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{children:"Joining Date"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:216,columnNumber:17},this),e.jsxDEV("input",{type:"date",name:"joining_date",value:l.joining_date,onChange:n},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:217,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:215,columnNumber:15},this),e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{children:"Status"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:226,columnNumber:17},this),e.jsxDEV("select",{name:"status",value:l.status,onChange:n,children:[e.jsxDEV("option",{value:"active",children:"Active"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:228,columnNumber:19},this),e.jsxDEV("option",{value:"inactive",children:"Inactive"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:229,columnNumber:19},this),e.jsxDEV("option",{value:"on_leave",children:"On Leave"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:230,columnNumber:19},this),e.jsxDEV("option",{value:"terminated",children:"Terminated"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:231,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:227,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:225,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:214,columnNumber:13},this),e.jsxDEV("div",{className:"form-row",children:e.jsxDEV("label",{className:"field",children:[e.jsxDEV("span",{children:"Expense Role"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:238,columnNumber:17},this),e.jsxDEV("select",{name:"expense_role",value:l.expense_role,onChange:n,children:[e.jsxDEV("option",{value:"employee",children:"Employee"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:240,columnNumber:19},this),e.jsxDEV("option",{value:"manager",children:"Manager"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:241,columnNumber:19},this),e.jsxDEV("option",{value:"owner",children:"Owner"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:242,columnNumber:19},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:239,columnNumber:17},this),e.jsxDEV("div",{className:"field-hint",children:"Determines expense approval permissions"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:244,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:237,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:236,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:180,columnNumber:11},this),m&&e.jsxDEV("div",{className:`feedback ${m.includes("success")?"success":"error"}`,children:m},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:252,columnNumber:13},this),e.jsxDEV("div",{className:"modal-actions",children:[e.jsxDEV("button",{className:"primary-button",type:"submit",disabled:f,children:[e.jsxDEV(y,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:263,columnNumber:15},this),f?"Adding...":"Add Employee"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:258,columnNumber:13},this),e.jsxDEV("button",{className:"secondary-button",type:"button",onClick:E,children:"Cancel"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:266,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:257,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:84,columnNumber:9},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:72,columnNumber:7},this),e.jsxDEV("style",{jsx:!0,children:`
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(8px);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          overflow-y: auto;
        }

        .modal-container {
          background: #ffffff;
          border-radius: 12px;
          padding: 24px;
          width: min(100%, 600px);
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
          border: 1px solid #e5e7eb;
          position: relative;
        }

        .modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 24px;
        }

        .modal-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
          margin: 4px 0 0 0;
        }

        .eyebrow {
          font-size: 0.8rem;
          color: #6b7280;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 500;
          margin: 0;
        }

        .icon-button {
          background: #f3f4f6;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 8px;
          cursor: pointer;
          color: #6b7280;
          transition: all 0.2s ease;
        }

        .icon-button:hover {
          background: #e5e7eb;
          color: #111827;
        }

        .modal-form {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .form-section {
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 20px;
          background: #f9fafb;
        }

        .form-section-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 1rem;
          font-weight: 600;
          color: #111827;
          margin: 0 0 16px 0;
          padding-bottom: 8px;
          border-bottom: 1px solid #e5e7eb;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 16px;
        }

        .form-row:last-child {
          margin-bottom: 0;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .field > span {
          font-size: 0.875rem;
          font-weight: 500;
          color: #374151;
        }

        .required {
          color: #ef4444;
        }

        .field input,
        .field select {
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: #ffffff;
          color: #111827;
          font-size: 0.875rem;
          transition: all 0.2s ease;
        }

        .field input:focus,
        .field select:focus {
          outline: none;
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
          background: #ffffff;
        }

        .field input.error,
        .field select.error {
          border-color: #ef4444;
          box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
        }

        .error-text {
          font-size: 0.8rem;
          color: #ef4444;
          margin-top: 4px;
        }

        .field-hint {
          font-size: 0.8rem;
          color: #6b7280;
          margin-top: 4px;
        }

        .feedback {
          padding: 12px;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .feedback.success {
          background: rgba(16, 185, 129, 0.1);
          color: #10b981;
          border: 1px solid rgba(16, 185, 129, 0.2);
        }

        .feedback.error {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          border: 1px solid rgba(239, 68, 68, 0.2);
        }

        .modal-actions {
          display: flex;
          gap: 12px;
          justify-content: flex-end;
          padding-top: 8px;
        }

        .primary-button,
        .secondary-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          font-size: 0.875rem;
          font-weight: 500;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .primary-button {
          background: #6366f1;
          color: white;
          border: 1px solid #6366f1;
        }

        .primary-button:hover:not(:disabled) {
          background: #4f46e5;
        }

        .primary-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .secondary-button {
          background: #f3f4f6;
          color: #374151;
          border: 1px solid #d1d5db;
        }

        .secondary-button:hover {
          background: #e5e7eb;
        }

        @media (max-width: 640px) {
          .form-row {
            grid-template-columns: 1fr;
          }
          
          .modal-container {
            padding: 16px;
            margin: 8px;
          }
          
          .modal-actions {
            flex-direction: column;
          }
        }
      `},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:277,columnNumber:7},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/AddEmployeeModal.jsx",lineNumber:71,columnNumber:5},this)}function Z({onMenuToggle:E,companyId:t}){const[f,m]=a.useState([]),[l,u]=a.useState(!0),[i,b]=a.useState(""),[h,c]=a.useState(!1),[n,v]=a.useState(!1),[S,o]=a.useState(""),[p,x]=a.useState(null);a.useEffect(()=>{D()},[t]);async function D(){try{u(!0);const s=localStorage.getItem("supabase.auth.token");if(!s){console.warn("No auth token found"),u(!1);return}const r=await fetch("/api/rest/v1/employees",{headers:{Authorization:`Bearer ${s}`,"Content-Type":"application/json",...t&&{"X-Company-ID":t}}});if(!r.ok)throw new Error("Failed to load employees");const d=await r.json();m(d.data||[])}catch(s){console.error("Error loading employees:",s),m([{id:1,full_name:"John Doe",email:"john@example.com",phone:"+91 98765 43210",department:"Engineering",designation:"Senior Developer",status:"active",expense_role:"employee",employee_code:"EMP-001"},{id:2,full_name:"Jane Smith",email:"jane@example.com",phone:"+91 98765 43211",department:"Marketing",designation:"Marketing Manager",status:"active",expense_role:"manager",employee_code:"EMP-002"}])}finally{u(!1)}}async function B(s){try{v(!0),o("");const{data:{session:r}}=await P(()=>import("./index-7pEpdR7R.js").then(N=>N.L),__vite__mapDeps([0,1,2,3,4,5])).then(N=>N.supabase.auth.getSession()),d=r==null?void 0:r.access_token;if(!d)throw new Error("Not authenticated");const{password:V,...g}=s,k=await fetch("/api/rest/v1/employees",{method:"POST",headers:{Authorization:`Bearer ${d}`,"Content-Type":"application/json",...t&&{"X-Company-ID":t}},body:JSON.stringify(g)}),A=await k.json();if(!k.ok)throw new Error(A.message||"Failed to add employee");const C=A.data,O=await fetch("/api/rest/v1/employee-auth/create-account",{method:"POST",headers:{Authorization:`Bearer ${d}`,"Content-Type":"application/json",...t&&{"X-Company-ID":t}},body:JSON.stringify({employee_id:C.id,email:g.email,password:V,send_invite_email:!1})}),w=await O.json();if(!O.ok)throw new Error(w.message||"Employee created but login setup failed");o("Employee added — they can now log in with their email and password."),m(N=>[{...C,has_login_access:!0},...N]),setTimeout(()=>{c(!1),o("")},2e3)}catch(r){console.error("Error adding employee:",r),o(r.message||"Failed to add employee. Please try again.")}finally{v(!1)}}async function H(s){x(s),c(!0)}async function U(s){if(confirm("Are you sure you want to delete this employee?"))try{const r=localStorage.getItem("supabase.auth.token");if(!r)throw new Error("No authentication token found");const d=await fetch(`/api/rest/v1/employees/${s}`,{method:"DELETE",headers:{Authorization:`Bearer ${r}`,"Content-Type":"application/json",...t&&{"X-Company-ID":t}}}),V=await d.json();if(!d.ok)throw new Error(V.message||"Failed to delete employee");m(g=>g.filter(k=>k.id!==s)),alert("Employee deleted successfully")}catch(r){console.error("Error deleting employee:",r),alert(r.message||"Failed to delete employee. Please try again.")}}function M(){c(!1),x(null),o("")}const j=f.filter(s=>(s.full_name||s.name||"").toLowerCase().includes(i.toLowerCase())||(s.email||"").toLowerCase().includes(i.toLowerCase())||(s.department||"").toLowerCase().includes(i.toLowerCase())||(s.employee_code||"").toLowerCase().includes(i.toLowerCase()));return e.jsxDEV(e.Fragment,{children:[e.jsxDEV("div",{className:"topbar",children:[e.jsxDEV("div",{style:{display:"flex",alignItems:"center",gap:10,flex:1,minWidth:0},children:[e.jsxDEV("button",{className:"mobile-menu-btn",type:"button",onClick:E,"aria-label":"Open menu",children:e.jsxDEV("div",{style:{width:18,height:18,display:"flex",alignItems:"center",justifyContent:"center"},children:"☰"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:193,columnNumber:13},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:192,columnNumber:11},this),e.jsxDEV("div",{className:"topbar-left-block",children:[e.jsxDEV("div",{className:"topbar-title",children:"Employees"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:196,columnNumber:13},this),e.jsxDEV("div",{className:"topbar-subtitle",children:"Manage employee information and access"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:197,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:195,columnNumber:11},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:191,columnNumber:9},this),e.jsxDEV("div",{style:{display:"flex",alignItems:"center",gap:10},children:e.jsxDEV("button",{className:"primary-button",type:"button",onClick:()=>c(!0),children:[e.jsxDEV(y,{size:15},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:206,columnNumber:13},this)," Add Employee"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:201,columnNumber:11},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:200,columnNumber:9},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:190,columnNumber:7},this),e.jsxDEV("div",{className:"page-body",children:e.jsxDEV("div",{className:"table-card",children:[e.jsxDEV("div",{className:"table-card-header",children:[e.jsxDEV("div",{style:{display:"flex",alignItems:"center",gap:10},children:[e.jsxDEV("span",{className:"table-card-title",children:"All Employees"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:215,columnNumber:15},this),e.jsxDEV("span",{className:"table-card-count",children:j.length},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:216,columnNumber:15},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:214,columnNumber:13},this),e.jsxDEV("div",{className:"dashboard-toolbar",children:e.jsxDEV("div",{className:"search-wrap dashboard-toolbar-search",children:[e.jsxDEV("span",{className:"search-icon",children:e.jsxDEV(I,{size:14},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:220,columnNumber:47},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:220,columnNumber:17},this),e.jsxDEV("input",{className:"search-input",value:i,onChange:s=>b(s.target.value),placeholder:"Search employees..."},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:221,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:219,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:218,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:213,columnNumber:11},this),l?e.jsxDEV("div",{style:{padding:40,textAlign:"center",color:"var(--muted)"},children:"Loading employees..."},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:232,columnNumber:13},this):j.length>0?e.jsxDEV("div",{className:"table-scroll-wrapper",children:e.jsxDEV("table",{className:"invoice-list-table",children:[e.jsxDEV("thead",{children:e.jsxDEV("tr",{children:[e.jsxDEV("th",{children:"Name"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:240,columnNumber:21},this),e.jsxDEV("th",{children:"Email"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:241,columnNumber:21},this),e.jsxDEV("th",{children:"Department"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:242,columnNumber:21},this),e.jsxDEV("th",{children:"Status"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:243,columnNumber:21},this),e.jsxDEV("th",{children:"Actions"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:244,columnNumber:21},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:239,columnNumber:19},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:238,columnNumber:17},this),e.jsxDEV("tbody",{children:j.map(s=>e.jsxDEV("tr",{children:[e.jsxDEV("td",{children:e.jsxDEV("div",{style:{display:"flex",alignItems:"center",gap:8},children:[e.jsxDEV("div",{className:"user-avatar",style:{width:32,height:32,fontSize:"0.75rem"},children:(s.full_name||s.name||"").split(" ").map(r=>r[0]).join("")},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:252,columnNumber:27},this),s.full_name||s.name]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:251,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:250,columnNumber:23},this),e.jsxDEV("td",{children:s.email},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:258,columnNumber:23},this),e.jsxDEV("td",{children:s.department},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:259,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("span",{className:`status-badge ${s.status==="active"?"saved":"pending"}`,children:s.status},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:261,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:260,columnNumber:23},this),e.jsxDEV("td",{children:e.jsxDEV("div",{className:"table-actions",children:[e.jsxDEV("button",{className:"table-link",type:"button",onClick:()=>H(s),children:[e.jsxDEV($,{size:13,style:{marginRight:3}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:268,columnNumber:29},this),"Edit"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:267,columnNumber:27},this),e.jsxDEV("button",{className:"table-link table-link-danger",type:"button",onClick:()=>U(s.id),children:[e.jsxDEV(q,{size:13,style:{marginRight:3}},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:271,columnNumber:29},this),"Delete"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:270,columnNumber:27},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:266,columnNumber:25},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:265,columnNumber:23},this)]},s.id,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:249,columnNumber:21},this))},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:247,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:237,columnNumber:15},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:236,columnNumber:13},this):e.jsxDEV("div",{className:"empty-state",children:[e.jsxDEV("div",{className:"empty-state-icon",children:e.jsxDEV(J,{size:40,strokeWidth:1},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:282,columnNumber:49},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:282,columnNumber:15},this),e.jsxDEV("h3",{children:i?"No employees found":"No employees yet"},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:283,columnNumber:15},this),e.jsxDEV("p",{children:i?"Try a different search term.":"Add your first employee to get started."},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:284,columnNumber:15},this),!i&&e.jsxDEV("button",{className:"primary-button",type:"button",onClick:()=>c(!0),children:[e.jsxDEV(y,{size:15},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:287,columnNumber:19},this)," Add Employee"]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:286,columnNumber:17},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:281,columnNumber:13},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:212,columnNumber:9},this)},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:211,columnNumber:7},this),h&&e.jsxDEV(X,{onClose:M,onAdd:B,loading:n,feedback:S},void 0,!1,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:296,columnNumber:9},this)]},void 0,!0,{fileName:"C:/Users/DEVANSH/OneDrive/Desktop/Smart Billing Desk/src/components/EmployeesPage.jsx",lineNumber:189,columnNumber:5},this)}export{Z as default};
