import Login from '@app/Views/Auth/Login.svelte';
import Reset from '@app/Views/Auth/Reset.svelte';
import ChangePassword from '@views/Auth/ChangePassword.svelte';
import Register from '@views/Auth/Register.svelte';
import Home from '@views/Home.svelte';
import NotFound from '@views/NotFound.svelte';

import POS from '@app/Views/POS/Index.svelte';
import ImportCategory from '@views/Category/Import.svelte';
import ListCategory from '@views/Category/List.svelte';
import ImportCustomer from '@views/Customer/Import.svelte';
import ListCustomer from '@views/Customer/List.svelte';
import CustomerStatement from '@views/Customer/Statement.svelte';
import ListExpense from '@views/Expense/List.svelte';
import ListGiftCard from '@views/GiftCard/List.svelte';
import KeepingForm from '@views/Keeping/Form.svelte';
import ListKeeping from '@views/Keeping/List.svelte';
import ListPayment from '@views/Payment/List.svelte';
import ListPrinter from '@views/Printer/List.svelte';
import ProductForm from '@views/Product/Form.svelte';
import ImportProduct from '@views/Product/Import.svelte';
import ListProduct from '@views/Product/List.svelte';
import ProductTrail from '@views/Product/Trail.svelte';
import PurchaseForm from '@views/Purchase/Form.svelte';
import ListPurchase from '@views/Purchase/List.svelte';
import ListRegister from '@views/Register/Index.svelte';
import SaleForm from '@views/Sale/Form.svelte';
import ListSale from '@views/Sale/List.svelte';
import ImportSupplier from '@views/Supplier/Import.svelte';
import ListSupplier from '@views/Supplier/List.svelte';
import ListTax from '@views/Tax/List.svelte';
import ListUnit from '@views/Unit/List.svelte';
import UserProfile from '@views/User/Profile.svelte';

import CustomerReport from '@views/Report/Customer.svelte';
import ExpenseReport from '@views/Report/Expense.svelte';
import GeneralReport from '@views/Report/General.svelte';
import KeepingReport from '@views/Report/Keeping.svelte';
import PaymentReport from '@views/Report/Payment.svelte';
import PurchaseReport from '@views/Report/Purchase.svelte';
import SaleReport from '@views/Report/Sale.svelte';
import SupplierReport from '@views/Report/Supplier.svelte';

import CustomerView from '@views/POS/CustomerView.svelte';
import Settings from '@views/Settings.svelte';
import ListUser from '@views/User/List.svelte';

const routes = {
  '/': Home,

  '/login': Login,
  '/reset': Reset,
  '/register': Register,
  '/change_password': ChangePassword,

  '/pos': POS,
  '/taxes': ListTax,
  '/units': ListUnit,
  '/sales': ListSale,
  '/sales/add': SaleForm,
  '/profile': UserProfile,
  '/expenses': ListExpense,
  '/keepings': ListKeeping,
  '/payments': ListPayment,
  '/printers': ListPrinter,
  '/products': ListProduct,
  '/customers': ListCustomer,
  '/purchases': ListPurchase,
  '/registers': ListRegister,
  '/suppliers': ListSupplier,
  '/categories': ListCategory,
  '/gift_cards': ListGiftCard,
  '/sales/edit/:id': SaleForm,
  '/keepings/add': KeepingForm,
  '/products/add': ProductForm,
  '/purchases/add': PurchaseForm,
  '/keepings/edit/:id': KeepingForm,
  '/products/import': ImportProduct,
  '/products/edit/:id': ProductForm,
  '/products/trail/:id': ProductTrail,
  '/purchases/edit/:id': PurchaseForm,
  '/categories/import': ImportCategory,
  '/customers/import': ImportCustomer,
  '/suppliers/import': ImportSupplier,
  '/customers/statement/:id': CustomerStatement,

  '/reports': GeneralReport,
  '/reports/sales': SaleReport,
  '/reports/purchases': PurchaseReport,
  '/reports/expenses': ExpenseReport,
  '/reports/payments': PaymentReport,
  '/reports/keepings': KeepingReport,
  '/reports/customers': CustomerReport,
  '/reports/suppliers': SupplierReport,

  '/users': ListUser,
  '/settings': Settings,
  '/customer_view': CustomerView,

  '*': NotFound,
};

export default routes;
