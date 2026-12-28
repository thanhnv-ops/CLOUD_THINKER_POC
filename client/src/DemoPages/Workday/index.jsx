import { Fragment } from "react";
import AppHeader from "../../Layout/AppHeader";
import AppSidebar from "../../Layout/AppSidebar";
import Select from "react-select";
import { useState } from "react";
import { useEffect } from "react";
import { CSSTransition, TransitionGroup } from "react-transition-group";
import PerfectScrollbar from "react-perfect-scrollbar";
import { Button, Col, Input, Modal, ModalBody, ModalHeader, Row, Table } from "reactstrap";
import WorkdayComponent from "./Components/WorkdayComponents";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import { useDispatch, useSelector } from "react-redux";
import { useCallback } from "react";
import { fetchBankApi } from "../../services/bankApiService";
import SweetAlert from "react-bootstrap-sweetalert";
import { verifyUser } from "../../reducers/userSlice";
import { addStkService, removeStkService } from "../../services/staffService";
import ShiftComponent from "./Components/ShiftComponent";

const Workday = () => {
    const [isMobile, setIsMobile] = useState(window.innerWidth < 526);
    const [loading, setLoading] = useState(false);
    const [infoModal, setInfoModal] = useState(false);
    const user = useSelector(state => state.user.user);
    const [banks, setBanks] = useState([]);
    const [bankInput, setBankInput] = useState({
        bankId: "",
        stk: "",
    });
    const [error, setError] = useState({
        status: false,
        message: "",
    });
    const dispatch = useDispatch();

    const updateScreenSize = () => {
        setIsMobile(window.innerWidth < 526);
    };

    const toggleInfoModal = () => {
        setInfoModal(!infoModal);
    };

    const getBanks = useCallback(async () => {
        try {
            const data = await fetchBankApi();
            setBanks(data.data);
        } catch (e) {
            console.log(e);
        }
    }, []);

    useEffect(() => {
        getBanks();
    }, [getBanks]);

    useEffect(() => {
        window.addEventListener("resize", updateScreenSize);

        return () => {
            window.removeEventListener("resize", updateScreenSize);
        };
    }, []);

    const addStk = async () => {
        try {
            setLoading(true);
            await addStkService(bankInput);
            dispatch(verifyUser(localStorage.getItem("token")));
            setBankInput({
                bankId: "",
                stk: "",
            });

            setLoading(false);
        } catch (error) {
            setInfoModal(false);
            setLoading(false);
            setError({
                status: true,
                message: error,
            });
            console.error(error);
        }
    };

    const deleteStk = async id => {
        try {
            setLoading(true);
            await removeStkService(id);
            dispatch(verifyUser(localStorage.getItem("token")));
            setLoading(false);
        } catch (error) {
            setInfoModal(false);
            setLoading(false);
            setError({
                status: true,
                message: error,
            });
            console.error(error);
        }
    };
    return (
        <Fragment>
            <AppHeader />
            <div className="app-main">
                <AppSidebar />
                <div className="app-main__outer">
                    <div className="app-main__inner" style={isMobile ? { padding: 0 } : {}}>
                        <div className="app-page-title">
                            <div className="page-title-wrapper">
                                <div className={"page-title-icon"}>
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="#3ac47d">
                                        <path d="M243.4 2.6l-224 96c-14 6-21.8 21-18.7 35.8S16.8 160 32 160l0 8c0 13.3 10.7 24 24 24l400 0c13.3 0 24-10.7 24-24l0-8c15.2 0 28.3-10.7 31.3-25.6s-4.8-29.9-18.7-35.8l-224-96c-8-3.4-17.2-3.4-25.2 0zM128 224l-64 0 0 196.3c-.6 .3-1.2 .7-1.8 1.1l-48 32c-11.7 7.8-17 22.4-12.9 35.9S17.9 512 32 512l448 0c14.1 0 26.5-9.2 30.6-22.7s-1.1-28.1-12.9-35.9l-48-32c-.6-.4-1.2-.7-1.8-1.1L448 224l-64 0 0 192-40 0 0-192-64 0 0 192-48 0 0-192-64 0 0 192-40 0 0-192zM256 64a32 32 0 1 1 0 64 32 32 0 1 1 0-64z" />
                                    </svg>
                                </div>
                                <div className={"page-title-heading"}>Quản lý ca làm việc</div>
                                <div className="page-title-actions">
                                    <Fragment>
                                        <Button className="btn-pill btn-shadow me-3" color="info" id="Tooltip-123" onClick={toggleInfoModal}>
                                            <FontAwesomeIcon icon={faPen} /> Cập nhật ngân hàng
                                        </Button>
                                    </Fragment>
                                </div>
                            </div>
                            <Modal isOpen={infoModal} toggle={toggleInfoModal} className="modal-lg" style={{ marginTop: "10rem" }}>
                                <ModalHeader toggle={toggleInfoModal}>Cập nhật ngân hàng</ModalHeader>
                                <ModalBody className="p-4">
                                    <Row className="mb-3">
                                        <Col xs={5}>
                                            <Select
                                                value={
                                                    banks
                                                        .map(bank => ({ value: bank._id, label: bank.bankName }))
                                                        .find(option => option.value === bankInput.bankId) || null
                                                }
                                                onChange={selected => {
                                                    setBankInput({ ...bankInput, bankId: selected.value });
                                                }}
                                                options={banks.map(bank => ({
                                                    value: bank._id,
                                                    label: bank.bankName,
                                                }))}
                                                placeholder="Chọn ngân hàng"
                                            />
                                        </Col>
                                        <Col xs={5}>
                                            <Input
                                                placeholder="Số tài khoản"
                                                value={bankInput.stk}
                                                onChange={e => setBankInput({ ...bankInput, stk: e.target.value })}
                                            />
                                        </Col>
                                        <Col xs={2}>
                                            <Button
                                                className="btn-pill btn-shadow me-3"
                                                color="primary"
                                                onClick={addStk}
                                                disabled={!bankInput.bankId || !bankInput.stk || loading}>
                                                Thêm
                                            </Button>
                                        </Col>
                                    </Row>
                                    <Row className="mb-3">
                                        <div className="scroll-area-sm">
                                            <PerfectScrollbar>
                                                <Table responsive hover striped bordered className="align-middle mb-0">
                                                    <thead>
                                                        <tr>
                                                            <th className="text-center">Ngân hàng</th>
                                                            <th className="text-center">Số tài khoản</th>
                                                            <th className="text-center">#</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {user.stks.map((stk, index) => (
                                                            <tr key={index}>
                                                                <td className="text-center">{stk.bankId.bankName}</td>
                                                                <td className="text-center">{stk.stk}</td>
                                                                <td className="text-center">
                                                                    <Button className="btn-pill" color="danger" onClick={() => deleteStk(stk._id)}>
                                                                        <FontAwesomeIcon icon={faTrashAlt} />
                                                                    </Button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </Table>
                                            </PerfectScrollbar>
                                        </div>
                                    </Row>
                                </ModalBody>
                            </Modal>
                        </div>
                        <Fragment>
                            <TransitionGroup>
                                <CSSTransition component="div" classNames="TabsAnimation" appear={true} timeout={1500} enter={false} exit={false}>
                                    <div>
                                        <Row>
                                            <Col md="12" lg="6">
                                                <WorkdayComponent isMobile={isMobile} />
                                            </Col>
                                            <Col md="12" lg="6">
                                                <ShiftComponent isMobile={isMobile} />
                                            </Col>
                                        </Row>
                                    </div>
                                </CSSTransition>
                            </TransitionGroup>
                        </Fragment>
                    </div>
                </div>
            </div>
            <SweetAlert title={error.message} show={error.status} type="error" onConfirm={() => setError({ status: false })} />
        </Fragment>
    );
};

export default Workday;
