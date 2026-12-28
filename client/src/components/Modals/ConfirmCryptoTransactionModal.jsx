import { Button, Modal, ModalHeader, ModalBody, ModalFooter, Row } from "reactstrap";
import { CopyToClipboard } from "react-copy-to-clipboard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy } from "@fortawesome/free-solid-svg-icons";
import { cryptoNum } from "../../utils/variables";

// Helper để format số
const formatCurrency = amount => {
    if (typeof amount !== "number" || isNaN(amount)) {
        return "0";
    }
    return amount / cryptoNum;
};

const formatRawCurrency = amount => {
    if (typeof amount !== "number" || isNaN(amount)) {
        return "0";
    }
    return amount / cryptoNum;
};

const ConfirmCryptoTransactionModal = ({ isOpen, toggle, transaction, boxAmount, onConfirm, loading, className }) => {
    if (!transaction) {
        return null;
    }
    
    const expectedBoxAmount = boxAmount + (transaction.amount || 0);

    return (
        <Modal isOpen={isOpen} toggle={toggle} className={className}>
            <ModalHeader toggle={toggle}>
                <span style={{ fontWeight: "bold" }}>Xác nhận đã nhận được tiền</span>
            </ModalHeader>
            <ModalBody>
                <Row>
                    <div className="card-border mb-3 card card-body border-primary">
                        <h5>
                            Số tiền trong box dự kiến:&nbsp;
                            <span className="fw-bold text-danger">{formatCurrency(expectedBoxAmount)} USDT</span>
                            <CopyToClipboard text={formatRawCurrency(expectedBoxAmount)}>
                                <button type="button" className="btn btn-success ms-1">
                                    <FontAwesomeIcon icon={faCopy} />
                                </button>
                            </CopyToClipboard>
                        </h5>
                    </div>
                </Row>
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
                <Button color="primary" onClick={onConfirm} disabled={loading}>
                    {loading ? "Đang xác nhận..." : "Xác nhận"}
                </Button>
            </ModalFooter>
        </Modal>
    );
};

export default ConfirmCryptoTransactionModal;
