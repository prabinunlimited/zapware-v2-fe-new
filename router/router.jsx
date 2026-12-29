// src/router/router.js
import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
} from "react-router-dom";

// Import components
import Login from "../src/features/Auth/Login/Login";
import SignUpIndividual from "../src/features/Auth/SignUp/SignUpIndividual";
import SignUpInstitution from "../src/features/Auth/SignUp/SignUpInstitution";
import SelectAccountType from "../src/features/Auth/Registration/AccountType";
import SelectPackage from "../src/features/Auth/Registration/SelectPackage/SelectPackage";
import OpenCurrencyAccount from "../src/features/Auth/SignUp/SelectCurrencyAccount/CurrencySelectAccount";
import PhoneVerification from "../src/features/Auth/Verification/PhoneVerification";
import KYCVerification from "../src/features/Auth/KYCVerification";
import KYCSuccess from "../src/features/Auth/KYCSuccess";
import KYCRejected from "../src/features/Auth/KYCRejected";
import PlaidCallback from "../src/features/Auth/Registration/Plaid/PlaidCallback";
import ForgotPassword from "../src/features/Auth/Password/ForgotPassword";
import Home from "../src/page/Home/Homepage";
import HomeRemit from "../src/page/Home/HomeRemit";
import Convert from "../src/page/Conversion/Convert";
import HeroSection from "../src/page/Rates/Rates";

// Import Beneficiary Components (ONLY existing files)
import Beneficiaries from "../src/page/Beneficiary/MyBeneficiaries/Beneficiaries";
import AddBeneficiary from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiary";
import EditBeneficiary from "../src/page/Beneficiary/EditBeneficiary/EditBeneficiary";

//BeneficiaryRequestRemit(New)
import AddBeneficiaryRequestRemit from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/Addbeneficiaryrequestremit";
import BeneficiaryLayout from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/BeneficiaryLayout/BeneficiaryLayout";
import BenefHome from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/BenficiaryHome/BenefHome";
import BenefTransactions from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/BenefTransactions/BenefTransactions";
import BeneficiarySenders from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/BenefSenders/BenefSenders";
import BeneficiaryProfile from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/BenefProfile/BenefProfile";
import AddBenefBank from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/AddBankRequestRemit/AddBankRequestRemit";
import BenefAllTransactions from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/BenefAllTransactions/BenefAllTransactions";
import BenefSupport from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/BenefSupport/BenefSupport";
import BenefRequestRemit from "../src/page/Beneficiary/AddBeneficiary/AddBeneficiaryRequestRemit/BenefRequestRemit/BenefRequestRemit";

// Import route guards
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";

import URLDebugger from "./URLDebugger";
import Profile from "../src/page/Profile/Profile";
import ChangePassword from "../src/page/Changepassword/ChangePassword";
import TransferBalancePage from "../src/page/Transfer/TransferBalancePage";
import DepositPage from "../src/page/Deposit/DepositPage";
import BankLink from "../src/page/Deposit/components/BankLink";
import CardPayment from "../src/page/Deposit/components/Card/CardPayment";
import CardPaymentIframe from "../src/page/Deposit/components/Card/CardPaymentIframe";
import Team from "../src/page/Team/Team";
import AddTeamMember from "../src/page/Team/AddNewMember";
import PayoutPage from "../src/page/Payout/PayoutPage";
import BankLetter from "./../src/page/BankLetter/BankLetter";
import Remittance from "../src/page/Remittance/remittance";
import RecurringRemit from "../src/page/Remittance/RecurringRemit/RecurringRemit"
import RequestRemit from "../src/page/RequestRemit/CustomerSide/RequestRemit";
import RecurringRemitDetail from "../src/page/Remittance/RecurringRemit/RecurringRemitDetail";
import CardPaymentSuccess from "../src/page/Deposit/components/Card/CardPaymentSuccess";
import MonthlyTransactions from "../src/components/Dashboard/Account/Transaction/MonthlyTransactions";
import AllTransactions from "../src/components/Dashboard/Account/Transaction/AllTransactions";
import SelectCountry from "../src/features/Auth/SignUp/SelectCountry";
import CustomerSupport from "../src/page/CustomerSupport/CustomerSupport";
import BusinessInformationEdit from "../src/page/Profile/BusinessInformationEdit/BusinessInformationEdit";
import ResponsiblePersonEdit from "../src/page/Profile/ResponsiblePersonEdit/ResponsiblePersonEdit";
import EditController from "../src/page/Profile/EditController/EditController";
import EditOwner from "../src/page/Profile/EditOwner/EditOwner";
import RequestToPay from "../src/page/RequestToPay/RequestToPay";
import PayByLinkSuccess from "../src/page/Deposit/PayByLinkSuccess";
import PayByLinkCancel from "../src/page/Deposit/PayByLinkCancel";
import EditCustomerDetails from "../src/page/Profile/EditIndividual/EditCustomerDetails";
import EditBusinessCustomerDetails from "../src/page/Profile/EditBusinessCustomerDetails/EditBusinessCustomerDetails";

const ProtectedLayout = () => {
  return (
    <>
      <URLDebugger />
      <ProtectedRoute />
    </>
  );
};

const router = createBrowserRouter([
  // Public routes - only accessible when not authenticated
  {
    path: "/",
    element: <PublicRoute />,
    children: [
      {
        index: true,
        element: <Login />,
      },
      {
        path: "selectaccounttype",
        element: <SelectAccountType />,
      },
      {
        path: "selectpackage",
        element: <SelectPackage />,
      },
      {
        path: "selectcountry",
        element: <SelectCountry />,
      },
      {
        path: "signupindividual",
        element: <SignUpIndividual />,
      },
      {
        path: "signupinstitution",
        element: <SignUpInstitution />,
      },
      {
        path: "opencurrencyaccount",
        element: <OpenCurrencyAccount />,
      },
      {
        path: "phoneverification",
        element: <PhoneVerification />,
      },
      {
        path: "kyc-verification",
        element: <KYCVerification />,
      },
      {
        path: "forgotpassword",
        element: <ForgotPassword />,
      },
      {
        path: "plaidcallback",
        element: <PlaidCallback />,
      },
      {
        path: "addbeneficiaryrequestremit",
        element: <AddBeneficiaryRequestRemit />,
      },
      {
        path: "rates",
        element: <HeroSection />,
      },
      {
        path: "pay-by-link-success",
        element: <PayByLinkSuccess />,
      },
      {
        path: "pay-by-link-cancel",
        element: <PayByLinkCancel />,
      },
      {
        path: "/kyc-success",
        element: <KYCSuccess />,
      },
      {
        path: "/kyc-rejected",
        element: <KYCRejected />,
      },
    ],
  },

  // Protected routes - only accessible when authenticated
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        path: "home/:customerUuid",
        element: <Home />,
      },
      {
        path: "monthlytransactions/:customerUuid",
        element: <MonthlyTransactions />,
      },
      {
        path: "alltransactions/:customerUuid/:selectedCurrencyCode?",
        element: <AllTransactions />,
      },
      {
        path: "transfer/:customerUid",
        element: <TransferBalancePage />,
      },
      {
        path: "deposit/:customerUid",
        element: <DepositPage />,
      },

      {
        path: "convert/:customerUuid",
        element: <Convert />,
      },
      {
        path: "linkbank/:customerUuid",
        element: <BankLink />,
      },
      {
        path: "deposit/:customerUid/:currency",
        element: <DepositPage />,
      },
      {
        path: "card",
        element: <CardPayment />,
      },
      {
        path: "/card/success",
        element: <CardPaymentSuccess />, // You need to create this component
      },
      {
        path: "cardiframe",
        element: <CardPaymentIframe />,
      },
      {
        path: "team/:customerUuid",
        element: <Team />,
      },
      {
        path: "addteam/:customerUuid",
        element: <AddTeamMember />
      },
      {
        path: "editmember/:customerUuid/:staffId",
        element: <AddTeamMember />
      },
      {
        path: "homeremit/:customerUuid",
        element: <HomeRemit />,
      },
      {
        path: "beneficiaries/:customerUuid",
        element: <Beneficiaries />,
      },
      {
        path: "addbeneficiary/:customerUuid",
        element: <AddBeneficiary />,
      },
      {
        path: "editbeneficiary/:beneficiaryId",
        element: <EditBeneficiary />,
      },
      {
        element: <BeneficiaryLayout />,
        children: [
          {
            path: "benefhome/:beneficiaryId",
            element: <BenefHome />,
          },
          {
            path: "beneftransactions/:beneficiaryId",
            element: <BenefTransactions />,
          },
          {
            path: "benefsenders/:beneficiaryId",
            element: <BeneficiarySenders />,
          },
          {
            path: "beneficiaryprofile/:beneficiaryId",
            element: <BeneficiaryProfile />,
          },
          {
            path: "addbenefbank/:beneficiaryId",
            element: <AddBenefBank />,
          },
          {
            path: "beneficiary-all-transactions/:beneficiaryId",
            element: <BenefAllTransactions />,
          },
          {
            path: "beneficiarysupport/:beneficiaryId",
            element: <BenefSupport />
          },
          {
            path: "beneficiary-requestremit/:beneficiaryId",
            element: <BenefRequestRemit />
          },
        ],
      },
      {
        path: "profile/:customerUuid",
        element: <Profile />,
      },
      {
        path: "change-password/:customerUuid",
        element: <ChangePassword />,
      },
      {
        path: "payout/:customerUuid",
        element: <PayoutPage />,
      },
      {
        path: "remittance/:customerUuid",
        element: <Remittance />,
      },
      {
        path: "recurring-remit/:customerUuid",
        element: <RecurringRemit />,
      },
      {
        path: "recurring-remit/:customerUuid/:recurringRemittanceId",
        element: <RecurringRemitDetail />,
      },
      {
        path: "/bankletter/:accountId",
        element: <BankLetter />,
      },
      {
        path: "customer-support/:customerUuid",
        element: <CustomerSupport />,
      },
      {
        path: "edit-business-information/:customerUuid",
        element: <BusinessInformationEdit />,
      },
      {
        path: "edit-responsible-person/:customerUuid",
        element: <ResponsiblePersonEdit />,
      },
      {
        path: "add-controller/:customerUuid",
        element: <EditController />,
      },
      {
        path: "edit-controller/:customerUuid/:controllerId?",
        element: <EditController />,
      },
      {
        path: "add-owner/:customerUuid",
        element: <EditOwner />,
      },
      {
        path: "edit-owner/:customerUuid/:ownerId?",
        element: <EditOwner />,
      },
      {
        path: "request-remit/:customerUuid",
        element: <RequestRemit />,
      },
      {
        path: "request-to-pay/:customerUuid",
        element: <RequestToPay />,
      },
    ],
  },

  {
    path: "/customers/edit/:customerUuid/:token",
    element: <EditCustomerDetails />,
  },

  {
    path: "/business_customer/edit/:customerUuid/:token",
    element: <EditBusinessCustomerDetails />,
  },

  // Fallback route
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);

export default router;