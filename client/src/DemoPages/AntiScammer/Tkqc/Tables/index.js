import { useCallback } from "react";
import { useState } from "react";
import Loader from "react-loaders";
import { Combobox } from "react-widgets/cjs";
import { Button, Card, CardFooter, CardHeader, Col, Input, Label, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import { createTkqcService, deleteTkqcService, fetchTkqcsService, updateTkqcService } from "../../../../antiScammerServices/tkqcService";
import { useEffect } from "react";
import SweetAlert from 'react-bootstrap-sweetalert';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import PaginationTable from "../../../Transactions/Tables/PaginationTable";

const TkqcTable = () => {
    const [loading, setLoading] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [tkqcs, setTkqcs] = useState({
        docs: [],
    });
    const [tkqc, setTkqc] = useState(null);
    const [createModal, setCreateModal] = useState(false);
    const [updateModal, setUpdateModal] = useState(false);
    const [deleteModal, setDeleteModal] = useState(false);
    const [error, setError] = useState({
        status: false,
        message: ''
    });
    const [filters, setFilters] = useState({
        page: 1,
        limit: 20,
        search: ''
    });
    const [createInput, setCreateInput] = useState({
        id: '',
        note: '',
        messengerId: ''
    });
    const [updateInput, setUpdateInput] = useState({
        id: '',
        note: '',
        messengerId: ''
    });
    const toggleCreate = () => {
        setCreateModal(!createModal);
    };

    const toggleUpdate = () => {
        setUpdateModal(!updateModal);
    };

    const toggleDelete = () => {
        setDeleteModal(!deleteModal);
    };

    const getTkqcs = useCallback(async () => {
        try {
            if (!filters.search) setLoading(true);
            const response = await fetchTkqcsService(filters);
            setTkqcs(response.data);
            setLoading(false);
        } catch (err) {
            console.log(err);
            setLoading(false);
            setError({
                status: true,
                message: err
            })
        }
    }, [filters]);

    useEffect(() => {
        getTkqcs();
    }, [getTkqcs]);

    const handleCreate = async () => {
        try {
            setCreateLoading(true);
            await createTkqcService({
                ids: createInput.id.split('\n'),
                note: createInput.note,
                messengerId: createInput.messengerId
            });
            await getTkqcs();
            setCreateInput({
                id: '',
                note: '',
                messengerId: ''
            })
            setCreateLoading(false);
            setCreateModal(false);
        } catch (err) {
            console.log(err);
            setCreateLoading(false);
            setCreateModal(false);
            setError({
                status: true,
                message: err
            })
        }
    };

    const handleUpdate = async () => {
        try {
            setCreateLoading(true);
            await updateTkqcService(tkqc._id, updateInput);
            await getTkqcs();
            setUpdateInput({
                id: '',
                note: '',
                messengerId: ''
            })
            setCreateLoading(false);
            setUpdateModal(false);
        } catch (err) {
            console.log(err);
            setCreateLoading(false);
            setUpdateModal(false);
            setError({
                status: true,
                message: err
            })
        }
    };

    const handleDelete = async () => {
        try {
            setCreateLoading(true);
            await deleteTkqcService(tkqc._id);
            await getTkqcs();
            setCreateLoading(false);
            setDeleteModal(false);
        } catch (err) {
            console.log(err);
            setCreateLoading(false);
            setDeleteModal(false);
            setError({
                status: true,
                message: err
            })
        }
    };

    return (<Card className="main-card mb-3">
        {loading ? (
            <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                <Loader type="ball-spin-fade-loader" />
            </div>
        ) : ( <>
            <CardHeader className="mt-2">
                <Button color="info" className="me-1 al-min-width-max-content" style={{minWidth: 'max-content', textTransform: 'none'}} onClick={toggleCreate}>
                    <FontAwesomeIcon icon={faPlus}></FontAwesomeIcon>
                </Button>
                <div className="btn-actions-pane-right">
                    <Input 
                        name="search"
                        value={filters.search}
                        placeholder="Search..."
                        onChange={(e) => {
                            setFilters({
                                ...filters,
                                search: e.target.value
                            })
                        }}
                        onKeyDown={(e) => e.key === "Enter" && getTkqcs()}
                    />
                </div> 
            </CardHeader>
            <Table responsive hover striped borderless className="align-middle mb-0">
                <thead>
                    <tr>
                        <th className="text-center">ID</th>
                        <th className="text-center">Messenger ID</th>
                        <th className="text-center">Ghi chú</th>
                        <th className="text-center">#</th>
                    </tr>
                </thead>
                <tbody>
                    {tkqcs.docs.map((item) => <tr>
                        <td className="text-center text-muted">{item.id}</td>
                        <td className="text-center text-muted">{item.messengerId}</td>
                        <td className="text-center text-muted" style={{maxWidth: '500px'}}>{item.note}</td>
                        <td className="text-center">
                            <button 
                                className="btn btn-sm btn-info me-1 mb-1" 
                                data-tooltip-id="my-tooltip" 
                                data-tooltip-content="Chỉnh sửa"
                                onClick={() => {
                                    setTkqc(item);
                                    setUpdateInput({
                                        id: item.id,
                                        note: item.note,
                                        messengerId: item.messengerId
                                    });
                                    setUpdateModal(true);
                                }}
                            >
                                <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                            </button>
                            <button className="btn btn-sm btn-danger me-1 mb-1" data-tooltip-id="my-tooltip" data-tooltip-content="Xóa" onClick={() => { setTkqc(item);setDeleteModal(true)}}>
                                <FontAwesomeIcon icon={faTrash}></FontAwesomeIcon>
                            </button>
                        </td>
                    </tr>)}
                </tbody>
            </Table>
            <CardFooter className="d-block text-center">
                <Row className="mt-2">
                    <Col md={11}>
                        <PaginationTable
                            totalPages={tkqcs.totalPages}
                            currentPage={tkqcs.page}
                            hasPrevPage={tkqcs.hasPrevPage}
                            hasNextPage={tkqcs.hasNextPage}
                            onPageChange={(page) => {
                                setFilters({
                                    ...filters,
                                    page
                                })
                            }}
                        />
                    </Col>
                    <Col md={1}>
                        <Combobox 
                            data={[20, 50, 100]} 
                            defaultValue={[10]} 
                            value={filters.limit} 
                            onChange={(value) => {
                               setFilters({
                                   ...filters,
                                   limit: value
                               })
                            }
                        }/>
                    </Col>
                </Row>

            </CardFooter>
        </>)}
        <Modal isOpen={createModal} toggle={toggleCreate} className="modal-lg" style={{marginTop: '10rem'}}>
            <ModalHeader toggle={toggleCreate}>Thêm TK quảng cáo</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleCreate()}>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>ID (Ngăn cách bởi dấu xuống dòng)</Label>
                    </Col>
                    <Col md={9}>
                        <textarea
                            className="form-control"
                            name="id"
                            id="id"
                            rows={5}
                            value={createInput.id}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/[\d\n]+/g);
                                setCreateInput((prev) => ({ ...prev, id: match ? match[0] : '' }));
                            }}
                            onKeyDown={(e) => e.key === "Enter" && e.stopPropagation()}
                        />
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Messenger Id</Label>
                    </Col>
                    <Col md={9}>
                        <Input
                            type="text"
                            name="messengerId"
                            value={createInput.messengerId}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setCreateInput((prev) => ({ ...prev, messengerId: match ? match[0] : '' }));
                            }}
                        />
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Ghi chú</Label>
                    </Col>
                    <Col md={9}>
                        <textarea
                            className="form-control"
                            name="note"
                            id="note"
                            rows={3}
                            value={createInput.note}
                            onChange={(e) => setCreateInput((prev) => ({ ...prev, note: e.target.value }))}
                        />
                    </Col>
                </Row>
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={toggleCreate}>Hủy</Button>
                <Button color="primary" className="me-1" onClick={handleCreate} disabled={createLoading}>{ createLoading ? 'Đang tạo...' : 'Tạo'}</Button>
            </ModalFooter>
        </Modal>
        <Modal isOpen={updateModal} toggle={toggleUpdate} className="modal-lg" style={{marginTop: '10rem'}}>
            <ModalHeader toggle={toggleUpdate}>Sửa TK quảng cáo</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleUpdate()}>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>ID</Label>
                    </Col>
                    <Col md={9}>
                        <Input
                            type="text"
                            name="id"
                            value={updateInput.id}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setUpdateInput((prev) => ({ ...prev, id: match ? match[0] : '' }));
                            }}
                        />
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Messenger Id</Label>
                    </Col>
                    <Col md={9}>
                        <Input
                            type="text"
                            name="messengerId"
                            value={updateInput.messengerId}
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setUpdateInput((prev) => ({ ...prev, messengerId: match ? match[0] : '' }));
                            }}
                        />
                    </Col>
                </Row>
                <Row className="mb-4">
                    <Col md={3}>
                        <Label>Ghi chú</Label>
                    </Col>
                    <Col md={9}>
                        <textarea
                            className="form-control"
                            name="note"
                            id="note"
                            rows={3}
                            value={updateInput.note}
                            onChange={(e) => setUpdateInput((prev) => ({ ...prev, note: e.target.value }))}
                        />
                    </Col>
                </Row>
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={toggleUpdate}>Hủy</Button>
                <Button color="primary" className="me-1" onClick={handleUpdate} disabled={createLoading}>{ createLoading ? 'Đang lưu...' : 'Lưu'}</Button>
            </ModalFooter>
        </Modal>
        <Modal isOpen={deleteModal} toggle={toggleDelete}>
            <ModalHeader toggle={toggleDelete}>Xoá TK quảng cáo</ModalHeader>
            <ModalBody>
                ID: {tkqc?.id} <br />
                Note: {tkqc?.note} <br />
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={toggleDelete}>Hủy</Button>
                <Button color="danger" className="me-1" onClick={handleDelete} disabled={createLoading}>{ createLoading ? 'Đang xoá...' : 'Xoá' }</Button>
            </ModalFooter>
        </Modal>    
        <SweetAlert title={error.message} show={error.status}
            type="error" onConfirm={() => setError({ status: false, message: '' })}/>
    </Card>)
};

export default TkqcTable;