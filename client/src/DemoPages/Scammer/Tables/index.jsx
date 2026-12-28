import { useCallback } from "react";
import { useState } from "react";
import Loader from "react-loaders";
import { Combobox } from "react-widgets/cjs";
import Select from "react-select";
import { Button, Card, CardFooter, CardHeader, Col, Input, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import { useEffect } from "react";
import SweetAlert from "react-bootstrap-sweetalert";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faPlus } from "@fortawesome/free-solid-svg-icons";
import { fetchBankApi } from "../../../services/bankApiService";
import PaginationTable from "../../Transactions/Tables/PaginationTable";
import { deleteStkService } from "../../../antiScammerServices/stkService";
import { createScammer, fetchScammers, updateScammer } from "../../../services/antiScammerService";
import ScamReportWizard from "../../../components/Wizard/ScamReport/ScamReportWizard";
import ScamUpdateWizard from "../../../components/Wizard/ScamUpdate/ScamUpdateWizard";

const ScammerTable = () => {
    const [loading, setLoading] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [scammers, setScammers] = useState({
        docs: [],
    });
    const [scammer, setScammer] = useState(null);
    const [banks, setBanks] = useState([]);
    const [createModal, setCreateModal] = useState(false);
    const [updateModal, setUpdateModal] = useState(false);
    const [deleteModal, setDeleteModal] = useState(false);
    const [error, setError] = useState({
        status: false,
        message: "",
    });
    const [filters, setFilters] = useState({
        page: 1,
        limit: 20,
        search: "",
    });

    const [updateInput, setUpdateInput] = useState({
        reportType: "",
        quote: "",
        name: "",
        uidFbs: [],
        uidInstagram: [],
        uidThreads: [],
        uidTwitter: [],
        uidTikTok: [],
        uidYoutube: [],
        uidGroupsFbs: [],
        phones: [],
        web: [],
        stkIds: [],
        nameVictim: [],
        phoneVictim: [],
        vtUidFbs: [],
        vtUidTikTok: [],
        vtUidYoutube: [],
        vtUidInstagram: [],
        vtUidTwitter: [],
        vtUidThreads: [],
        assetsUidFbs: [],
        assetsUidInstagram: [],
        assetsUidTwitter: [],
        assetsUidYoutube: [],
        assetsUidTikTok: [],
        assetsUidThreads: [],
        bmId: [],
        tkqcId: [],
        assetsScammed: "",
        files: [],
        note: "",
    });

    const updateFormData = (key, value) => {
        console.log(key, value);
        setUpdateInput(prevState => ({
            ...prevState,
            [key]: value,
        }));
    };

    const toggleCreate = () => {
        setCreateModal(!createModal);
    };

    const toggleUpdate = () => {
        setUpdateModal(!updateModal);
        return updateInput;
    };

    const toggleDelete = () => {
        setDeleteModal(!deleteModal);
    };

    const getScammers = useCallback(async () => {
        try {
            if (!filters.search) setLoading(true);
            const response = await fetchScammers(filters);
            setScammers(response.data);
            setLoading(false);
        } catch (err) {
            console.log(err);
            setLoading(false);
            setError({
                status: true,
                message: err,
            });
        }
    }, [filters]);

    const getBanks = useCallback(async () => {
        try {
            const response = await fetchBankApi();
            setBanks(response.data);
        } catch (err) {
            console.log(err);
        }
    }, []);

    useEffect(() => {
        getScammers();
        getBanks();
    }, [getScammers, getBanks]);

    const handleCreate = async formData => {
        try {
            setCreateLoading(true);

            await createScammer(formData);
            await getScammers();

            setCreateLoading(false);
            setCreateModal(false);
        } catch (err) {
            console.log(err);
            setCreateLoading(false);
            setCreateModal(false);
            setError({
                status: true,
                message: err,
            });
        }
    };

    const handleUpdate = async formData => {
        try {
            setCreateLoading(true);

            await updateScammer(scammer._id, formData);
            await getScammers();

            setCreateLoading(false);
            setUpdateModal(false);
        } catch (err) {
            console.log(err);
            setCreateLoading(false);
            setUpdateModal(false);
            setError({
                status: true,
                message: err,
            });
        }
    };

    const handleDelete = async () => {
        try {
            setCreateLoading(true);
            // await deleteScammerService(scammer._id);
            await getScammers();
            setCreateLoading(false);
            setDeleteModal(false);
        } catch (err) {
            console.log(err);
            setCreateLoading(false);
            setDeleteModal(false);
            setError({
                status: true,
                message: err,
            });
        }
    };

    const getBankName = code => {
        const bank = banks.find(b => b.bankCode === code);
        return bank ? bank.bankName : code;
    };

    return (
        <Card className="main-card mb-3">
            {loading ? (
                <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                    <Loader type="ball-spin-fade-loader" />
                </div>
            ) : (
                <>
                    <CardHeader className="mt-2">
                        <Button
                            color="info"
                            className="me-1 al-min-width-max-content"
                            style={{ minWidth: "max-content", textTransform: "none" }}
                            onClick={toggleCreate}>
                            <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                        </Button>
                        <div className="btn-actions-pane-right">
                            <Input
                                name="search"
                                value={filters.search}
                                placeholder="Search..."
                                onChange={e => {
                                    setFilters({
                                        ...filters,
                                        search: e.target.value,
                                    });
                                }}
                                onKeyDown={e => e.key === "Enter" && getScammers()}
                            />
                        </div>
                    </CardHeader>
                    <Table responsive hover striped borderless className="align-middle mb-0">
                        <thead>
                            <tr>
                                <th className="text-center">Tên scammer</th>
                                <th className="text-center">UID FB</th>
                                <th className="text-center">SĐT</th>
                                <th className="text-center">Tài khoản ngân hàng</th>
                                <th className="text-center">Tên nạn nhân</th>
                                <th className="text-center">UID FB nạn nhân</th>
                                <th className="text-center">SĐT nạn nhân</th>
                                <th className="text-center">ID group</th>
                                <th className="text-center">UID tài sản fb</th>
                                <th className="text-center">BM</th>
                                <th className="text-center">ID TKQC</th>
                                <th className="text-center">ID Tiktok</th>
                                <th className="text-center">Web</th>
                                <th className="text-center">Khác</th>
                                <th className="text-center">Ghi chú</th>
                                <th className="text-center">#</th>
                            </tr>
                        </thead>
                        <tbody>
                            {scammers.docs.map(item => (
                                <tr>
                                    <td className="text-center text-muted">{item.name}</td>
                                    <td className="text-center text-muted">
                                        {item.uidFbs.map(uidFb => (
                                            <>
                                                {uidFb}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">
                                        {item.phones.map(phone => (
                                            <>
                                                {phone}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">
                                        {item.stkIds.map(stk => (
                                            <>
                                                {stk.bankId.short_name} - {stk.stk} - {stk.name}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">{item.nameVictim}</td>
                                    <td className="text-center text-muted">
                                        {item.vtUidFbs.map(uidFb => (
                                            <>
                                                {uidFb}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">
                                        {item.phoneVictim.map(phone => (
                                            <>
                                                {phone}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">
                                        {item.uidGroupsFbs.map(id => (
                                            <>
                                                {id}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">
                                        {item.assetsUidFbs.map(id => (
                                            <>
                                                {id}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">
                                        {item.bmId.map(uidFb => (
                                            <>
                                                {uidFb}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">
                                        {item.tkqcId.map(uidFb => (
                                            <>
                                                {uidFb}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">
                                        {item.uidTikTok.map(id => (
                                            <>
                                                {id}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted">
                                        {item.web.map(uidFb => (
                                            <>
                                                {uidFb}
                                                <br />
                                            </>
                                        ))}
                                    </td>
                                    <td className="text-center text-muted" style={{ maxWidth: "200px" }}>
                                        {item.assetsScammed}
                                    </td>
                                    <td className="text-center text-muted" style={{ maxWidth: "200px" }}>
                                        {item.note}
                                    </td>
                                    <td className="text-center">
                                        <button
                                            className="btn btn-sm btn-info me-1 mb-1"
                                            data-tooltip-id="my-tooltip"
                                            data-tooltip-content="Chỉnh sửa"
                                            onClick={async () => {
                                                setScammer(item);
                                                await setUpdateInput({
                                                    reportType: item.reportType || "",
                                                    quote: item.quote || "",
                                                    name: item.name || "",
                                                    uidFbs: item.uidFbs || [],
                                                    uidInstagram: item.uidInstagram || [],
                                                    uidThreads: item.uidThreads || [],
                                                    uidTwitter: item.uidTwitter || [],
                                                    uidTikTok: item.uidTikTok || [],
                                                    uidYoutube: item.uidYoutube || [],
                                                    uidGroupsFbs: item.uidGroupsFbs || [],
                                                    phones: item.phones || [],
                                                    web: item.web || [],
                                                    stkIds: item.stkIds.map(stk => ({ bankCode: stk.bankId.bankCode, stk: stk.stk, name: stk.name })),
                                                    nameVictim: item.nameVictim || [],
                                                    phoneVictim: item.phoneVictim || [],
                                                    vtUidFbs: item.vtUidFbs || [],
                                                    vtUidTikTok: item.vtUidTikTok || [],
                                                    vtUidYoutube: item.vtUidYoutube || [],
                                                    vtUidInstagram: item.vtUidInstagram || [],
                                                    vtUidTwitter: item.vtUidTwitter || [],
                                                    vtUidThreads: item.vtUidThreads || [],
                                                    assetsUidFbs: item.assetsUidFbs || [],
                                                    assetsUidInstagram: item.assetsUidInstagram || [],
                                                    assetsUidTwitter: item.assetsUidTwitter || [],
                                                    assetsUidYoutube: item.assetsUidYoutube || [],
                                                    assetsUidTikTok: item.assetsUidTikTok || [],
                                                    assetsUidThreads: item.assetsUidThreads || [],
                                                    bmId: item.bmId || [],
                                                    tkqcId: item.tkqcId || [],
                                                    assetsScammed: item.assetsScammed || "",
                                                    files: [],
                                                    note: item.note || "",
                                                });
                                                toggleUpdate();
                                            }}>
                                            <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                                        </button>
                                        {/* <button
                                            className="btn btn-sm btn-danger me-1 mb-1"
                                            data-tooltip-id="my-tooltip"
                                            data-tooltip-content="Xóa"
                                            onClick={() => {
                                                setScammer(item);
                                                setDeleteModal(true);
                                            }}>
                                            <FontAwesomeIcon icon={faTrash}></FontAwesomeIcon>
                                        </button> */}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                    <CardFooter className="d-block text-center">
                        <Row className="mt-2">
                            <Col md={11}>
                                <PaginationTable
                                    totalPages={scammers.totalPages}
                                    currentPage={scammers.page}
                                    hasPrevPage={scammers.hasPrevPage}
                                    hasNextPage={scammers.hasNextPage}
                                    onPageChange={page => {
                                        setFilters({
                                            ...filters,
                                            page,
                                        });
                                    }}
                                />
                            </Col>
                            <Col md={1}>
                                <Combobox
                                    data={[20, 50, 100]}
                                    defaultValue={[10]}
                                    value={filters.limit}
                                    onChange={value => {
                                        setFilters({
                                            ...filters,
                                            limit: value,
                                        });
                                    }}
                                />
                            </Col>
                        </Row>
                    </CardFooter>
                </>
            )}

            <ScamReportWizard isOpen={createModal} toggle={toggleCreate} onSubmit={handleCreate} />
            <ScamUpdateWizard
                isOpen={updateModal}
                toggle={toggleUpdate}
                formData={updateInput}
                updateFormData={updateFormData}
                onSubmit={handleUpdate}
            />

            <Modal isOpen={deleteModal} toggle={toggleDelete}>
                <ModalHeader toggle={toggleDelete}>Xoá scammer</ModalHeader>
                <ModalBody>
                    UID: {scammer?.uidFb} <br />
                    Username: {scammer?.username} <br />
                    Name: {scammer?.name} <br />
                    Phone: {scammer?.phone} <br />
                    Bank: {getBankName(scammer?.stkId?.bankCode)} - {scammer?.stkId?.stk} - {scammer?.stkId?.name} <br />
                    Note: {scammer?.note} <br />
                </ModalBody>
                <ModalFooter>
                    <Button color="secondary" onClick={toggleDelete}>
                        Hủy
                    </Button>
                    <Button color="danger" className="me-1" onClick={handleDelete} disabled={createLoading}>
                        {createLoading ? "Đang xoá..." : "Xoá"}
                    </Button>
                </ModalFooter>
            </Modal>
            <SweetAlert title={error.message} show={error.status} type="error" onConfirm={() => setError({ status: false, message: "" })} />
        </Card>
    );
};

export default ScammerTable;
