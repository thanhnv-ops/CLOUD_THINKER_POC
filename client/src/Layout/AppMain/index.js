import { Route, Redirect, Switch } from "react-router-dom";
import React, { Suspense, lazy, Fragment, useState, useEffect, useCallback } from "react";
import Loader from "react-loaders";
import { ToastContainer } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";

// Helper Components
import PrivateRoute, { AdminRoute } from "./PrivateRoute"; // Giả sử PrivateRoute.js ở cùng thư mục
import PageLoader from "./PageLoader"; // Giả sử PageLoader.js ở cùng thư mục

// Services
import { verifyToken } from "../../services/authService";
import { fetchQuickAnswers } from "../../services/quickAnswer.service";

// Redux Slices
import { authSuccess, logout } from "../../reducers/userSlice";

// Components
import ModalBill from "./ModalBill";
// --- Page Components (Lazy Loaded) ---
const UserPages = lazy(() => import("../../DemoPages/UserPages"));
const General = lazy(() => import("../../DemoPages/Dashboards/General"));
const StaffStatistic = lazy(() => import("../../DemoPages/Dashboards/StaffStatistic"));
const CryptoGeneral = lazy(() => import("../../DemoPages/Dashboards/CryptoGeneral"));
const CryptoStaffStatistic = lazy(() => import("../../DemoPages/Dashboards/CryptoStaffStatistic"));
const Transactions = lazy(() => import("../../DemoPages/Transactions"));
const CreateTransaction = lazy(() => import("../../DemoPages/CreateTransaction"));
const Bills = lazy(() => import("../../DemoPages/Bills"));
const Bill = lazy(() => import("../../DemoPages/Bill"));
const Box = lazy(() => import("../../DemoPages/Box"));
const Boxes = lazy(() => import("../../DemoPages/Boxes"));
const Customers = lazy(() => import("../../DemoPages/Customers"));
const Profile = lazy(() => import("../../DemoPages/Profile"));
const ChangePassword = lazy(() => import("../../DemoPages/ChangePassword"));
const QuickReply = lazy(() => import("../../DemoPages/QuickReply"));
const Workday = lazy(() => import("../../DemoPages/Workday"));
const AntiScammer = lazy(() => import("../../DemoPages/AntiScammer"));
// Crypto Pages
const CryptoTransactions = lazy(() => import("../../DemoPages/CryptoTransactions"));
const CreateCryptoTransaction = lazy(() => import("../../DemoPages/CreateCryptoTransaction"));
const CryptoBox = lazy(() => import("../../DemoPages/CryptoBox"));
const CryptoBills = lazy(() => import("../../DemoPages/CryptoBills"));
const CryptoBill = lazy(() => import("../../DemoPages/CryptoBill"));
const CryptoBoxes = lazy(() => import("../../DemoPages/CryptoBoxes"));
const CryptoTransaction = lazy(() => import("../../DemoPages/CryptoTransaction"));

// --- Admin Page Components (Lazy Loaded) ---
const Permissions = lazy(() => import("../../DemoPages/Permissions"));
const Roles = lazy(() => import("../../DemoPages/Roles"));
const Staffs = lazy(() => import("../../DemoPages/Staffs"));
const Logs = lazy(() => import("../../DemoPages/Logs"));
const FeeConfig = lazy(() => import("../../DemoPages/FeeConfig"));
const BankAccountConfig = lazy(() => import("../../DemoPages/BankAccountConfig"));
const Setting = lazy(() => import("../../DemoPages/Setting"));
const QuickAnswer = lazy(() => import("../../DemoPages/QuickAnswer"));
const Tag = lazy(() => import("../../DemoPages/Tag"));
const Currencies = lazy(() => import("../../DemoPages/Currencies"));
const Crypto = lazy(() => import("../../DemoPages/Crypto"));
const CryptoFee = lazy(() => import("../../DemoPages/CryptoFee"));
const Messenger = lazy(() => import("../../DemoPages/MessengerInfo"));

// --- Anti Scammer Page Components (Lazy Loaded) ---
const Scammer = lazy(() => import("../../DemoPages/Scammer"));

const routesConfig = [
    // User Routes
    { path: "/dashboards/general", component: General, exact: true },
    { path: "/dashboards/staff", component: StaffStatistic, exact: true },
    { path: "/dashboards/crypto-general", component: CryptoGeneral, exact: true },
    { path: "/dashboards/crypto-staff", component: CryptoStaffStatistic, exact: true },
    { path: "/transactions", component: Transactions, exact: true },
    { path: "/create-transaction", component: CreateTransaction, exact: true },
    { path: "/bills", component: Bills, exact: true },
    { path: "/bill/:id", component: Bill, exact: true },
    { path: "/boxes", component: Boxes, exact: true },
    { path: "/box/:id", component: Box, exact: true },
    { path: "/customers", component: Customers, exact: true },
    { path: "/profile", component: Profile, exact: true },
    { path: "/change-password", component: ChangePassword, exact: true },
    { path: "/workday", component: Workday, exact: true },
    { path: "/anti-scammer", component: AntiScammer, exact: true },
    { path: "/config/setting", component: Setting, exact: true },
    { path: "/config/quick-answer", component: QuickAnswer, exact: true },
    { path: "/config/tag", component: Tag, exact: true },
    { path: "/quick-reply", component: QuickReply, exact: true, props: true }, // 'props: true' để đánh dấu route này cần props đặc biệt
    // Crypto routes
    { path: "/crypto-transactions", component: CryptoTransactions, exact: true },
    { path: "/create-crypto-transaction", component: CreateCryptoTransaction, exact: true },
    { path: "/crypto-box/:id", component: CryptoBox, exact: true },
    { path: "/crypto-bills", component: CryptoBills, exact: true },
    { path: "/crypto-bill/:id", component: CryptoBill, exact: true },
    { path: "/crypto-boxes", component: CryptoBoxes, exact: true },
    { path: "/crypto-transaction/:id", component: CryptoTransaction, exact: true },
    // Admin Routes
    { path: "/permission", component: Permissions, exact: true, admin: true },
    { path: "/role", component: Roles, exact: true, admin: true },
    { path: "/staff", component: Staffs, exact: true, admin: true },
    { path: "/logs", component: Logs, exact: true, admin: true },
    { path: "/config/fee", component: FeeConfig, exact: true, admin: true },
    { path: "/config/crypto-fee", component: CryptoFee, exact: true, admin: true },
    { path: "/config/bank-account", component: BankAccountConfig, exact: true, admin: true },
    { path: "/config/currencies", component: Currencies, exact: true, admin: true },
    { path: "/config/wallets", component: Crypto, exact: true, admin: true },
    { path: "/messenger", component: Messenger, exact: true, admin: true },
    // Anti Scammer Routes
    { path: "/scammer", component: Scammer, exact: true },
];

const AppMain = () => {
    const [isAuth, setIsAuth] = useState(null);
    const [isAdmin, setIsAdmin] = useState(null);
    const [tokenState] = useState(localStorage.getItem("token"));
    const dispatch = useDispatch();

    const isLogout = useSelector(state => state.user.isLogout);
    useEffect(() => {
        const checkAuth = async () => {
            if (!tokenState) {
                setIsAuth(false);
                setIsAdmin(false);
                return;
            }
            try {
                const userData = await verifyToken(tokenState);
                if (!userData.user) {
                    localStorage.removeItem("token");
                    dispatch(logout());
                    setIsAuth(false);
                    setIsAdmin(false);
                }

                if (userData.user.is_admin === 1) setIsAdmin(true);
                dispatch(authSuccess(userData));
                setIsAuth(true);
            } catch (error) {
                // localStorage.removeItem("token");
                // dispatch(logout());
                // setIsAuth(false);
            }
        };

        checkAuth();
    }, [dispatch, tokenState]);

    const [quickAnswers, setQuickAnswers] = useState([]);

    const getQuickAnswers = useCallback(async () => {
        const res = await fetchQuickAnswers();
        setQuickAnswers(res.quickAnswers);
    }, []);

    if (isAuth === null)
        return (
            <div className="loader-container">
                <div className="loader-container-inner">
                    <div className="text-center">
                        <Loader type="ball-pulse-sync" />
                    </div>
                    <h6 className="mt-3">Please wait a minute ...</h6>
                </div>
            </div>
        );

    return (
        <Fragment>
            <Suspense fallback={<PageLoader />}>
                <Switch>
                    {/* Map over the route config to generate routes */}
                    {routesConfig.map((route, index) => {
                        const RouteComponent = route.admin ? AdminRoute : PrivateRoute;
                        const routeProps = {
                            isAuth: isAuth,
                            isAdmin: isAdmin,
                            key: index,
                            path: route.path,
                            exact: route.exact,
                            component: route.props
                                ? props => <route.component {...props} quickAnswers={quickAnswers} getQuickAnswers={getQuickAnswers} />
                                : route.component,
                        };
                        return <RouteComponent {...routeProps} />;
                    })}

                    {/* Special Routes */}
                    <Route path="/login" render={() => (isAuth && !isLogout ? <Redirect to="/transactions" /> : <UserPages />)} />

                    {/* Default redirect */}
                    <Route exact path="/" render={() => <Redirect to="/transactions" />} />
                </Switch>
            </Suspense>

            {isAuth && <ModalBill />}
            <ToastContainer />
        </Fragment>
    );
};

export default AppMain;
