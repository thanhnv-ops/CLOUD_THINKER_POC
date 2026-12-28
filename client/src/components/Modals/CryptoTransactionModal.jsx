import { Button, Modal, ModalHeader, ModalBody, ModalFooter } from "reactstrap";
import { cryptoNum } from "../../utils/variables";

const formatCurrency = amount => {
    if (typeof amount !== "number" || isNaN(amount)) {
        return "0";
    }
    return amount / cryptoNum;
};

const CryptoTransactionModal = ({
    isOpen,
    toggle,
    title,
    transaction,
    onConfirm,
    actionButtonText,
    actionButtonColor = "primary",
    loading,
    loadingText,
    className,
}) => {
    if (!transaction) {
        return null;
    }

    return (
        <Modal isOpen={isOpen} toggle={toggle} className={className}>
            <ModalHeader toggle={toggle}>
                <span style={{ fontWeight: "bold" }}>{title}</span>
            </ModalHeader>
            <ModalBody>
                Mã check: {transaction.checkCode} <br />
                Sàn: {transaction.cryptoId?.platform} <br />
                Số tiền: {formatCurrency(transaction.amount)} USDT <br />
                Phí: {formatCurrency(transaction.fee)} USDT <br />
                Tiền tip: {formatCurrency(transaction.bonus)} USDT <br />
                Tổng tiền: <span className="fw-bold text-danger">{formatCurrency(transaction.totalAmount)} USDT</span>
            </ModalBody>
            <ModalFooter>
                <Button color="link" onClick={toggle}>
                    Cancel
                </Button>
                <Button color={actionButtonColor} onClick={onConfirm} disabled={loading}>
                    {loading ? loadingText : actionButtonText}
                </Button>
            </ModalFooter>
        </Modal>
    );
};

export default CryptoTransactionModal;
