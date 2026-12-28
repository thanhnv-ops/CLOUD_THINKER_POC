import ThemeOptions from "./ThemeOptions";
import userReducer from "./userSlice";
import transactionsReducer from "./transactionsSlice";
import billsReducer from "./billsSlice";
import boxReducer from "./boxSlice";
import customerReducer from "./customerSlice";
import workdayReducer from "./workdaySlice";
import shiftReducer from "./shiftSlice";
import cryptoTransactionReducer from "./cryptoTransactionSlice";
import quickAnswersReducer from "./quickAnswerSlice";
import cryptoBoxReducer from "./cryptoBoxTransactionSlice";
import cryptoBillReducer from "./cryptoBillSlice";

const reducer = {
    ThemeOptions,
    user: userReducer,
    transactions: transactionsReducer,
    bills: billsReducer,
    box: boxReducer,
    customer: customerReducer,
    workday: workdayReducer,
    shift: shiftReducer,
    cryptoTransaction: cryptoTransactionReducer,
    quickAnswer: quickAnswersReducer,
    cryptoBox: cryptoBoxReducer,
    cryptoBill: cryptoBillReducer,
};

export default reducer;
