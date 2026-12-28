import { useCallback } from "react";
import { useState } from "react";
import Loader from "react-loaders";
import { Combobox } from "react-widgets/cjs";
import Select from "react-select";
import { Button, Card, CardFooter, CardHeader, Col, Input, InputGroup, Label, ListGroup, ListGroupItem, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import { createCustomerService, deleteCustomerService, fetchCustomersService, updateCustomerService } from "../../../../antiScammerServices/customerService";
import { useEffect } from "react";
import SweetAlert from 'react-bootstrap-sweetalert';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faPlus, faTrash, faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import PaginationTable from "../../../Transactions/Tables/PaginationTable";
import { fetchBankApi } from "../../../../services/bankApiService";
import { SERVER_URL } from "../../../../services/url";
import ToggleWhitelist from "./ToggleWhitelist";
import { CKEditor } from "ckeditor4-react";

const CustomerTable = () => {
    const [loading, setLoading] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [customers, setCustomers] = useState({
        docs: [],
    });
    const [customer, setCustomer] = useState(null);
    const [banks, setBanks] = useState([]);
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
        facebookId: '',
        nameCustomer: '',
        stks: [],
        phone: '',
        description: ''
    });
    const [updateInput, setUpdateInput] = useState({
        facebookId: '',
        nameCustomer: '',
        stks: [],
        phone: '',
        description: ''
    });
    const [ stk, setStk ] = useState({
        bankCode: '',
        stk: '',
        name: '',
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

    const getCustomers = useCallback(async () => {
        try {
            if (!filters.search) setLoading(true);
            const response = await fetchCustomersService(filters);
            setCustomers(response.data);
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

    const getBanks = useCallback(async () => {
        try {
            const response = await fetchBankApi();
            setBanks(response.data);
        } catch (err) {
            console.log(err);
        }
    }, []);

    useEffect(() => {
        getCustomers();
        getBanks();
    }, [getCustomers, getBanks]);

    const handleCreate = async () => {
        try {
            setCreateLoading(true);
            await createCustomerService(createInput);
            await getCustomers();
            setCreateInput({
                facebookId: '',
                nameCustomer: '',
                stks: [],
                phone: '',
                description: ''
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
            await updateCustomerService(customer._id, updateInput);
            await getCustomers();
            setUpdateInput({
                facebookId: '',
                nameCustomer: '',
                stks: [],
                phone: '',
                description: ''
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
            await deleteCustomerService(customer._id);
            await getCustomers();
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

    const getBankName = (code) => {
        const bank = banks.find(b => b.bankCode === code);
        return bank ? bank.bankName : code;
    };

    const handleAddStk = () => {
        if (!stk.bankCode || !stk.stk) return;
        if (createInput.stks.find(item => (item.stk === stk.stk && item.bankCode === stk.bankCode))) {
            setStk({
                bankCode: '',
                stk: '',
                name: '',
            });
            return;
        }
        setCreateInput({
            ...createInput,
            stks: [...createInput.stks, stk]
        })
        setStk({
            bankCode: '',
            stk: '',
            name: '',
        });
    }

    const handleDeleteStk = (value) => {
        setCreateInput({
            ...createInput,
            stks: createInput.stks.filter(item => item !== value)
        })
    }

    const handleAddStkUpdate = () => {
        if (!stk.bankCode || !stk.stk) return;
        if (updateInput.stks.find(item => (item.stk === stk.stk && item.bankCode === stk.bankCode))) {
            setStk({
                bankCode: '',
                stk: '',
                name: '',
            });
            return;
        }
        setUpdateInput({
            ...updateInput,
            stks: [...updateInput.stks, stk]
        })
        setStk({
            bankCode: '',
            stk: '',
            name: '',
        });
    }

    const handleDeleteStkUpdate = async(value) => {
        setUpdateInput({
            ...updateInput,
            stks: updateInput.stks.filter(item => item !== value)
        })
    }

    return (<Card className="main-card mb-3">
        {loading ? (
            <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                <Loader type="ball-spin-fade-loader" />
            </div>
        ) : ( <>
            <CardHeader>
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
                        onKeyDown={(e) => e.key === "Enter" && getCustomers()}
                    />
                </div> 
            </CardHeader>
            <Table responsive hover striped borderless className="align-middle mb-0">
                <thead>
                    <tr>
                        <th className="text-center">Facebook ID</th>
                        <th className="text-center">Avatar</th>
                        <th className="text-center">Tên</th>
                        <th className="text-center">White list</th>
                        <th className="text-center">#</th>
                    </tr>
                </thead>
                <tbody>
                    {customers.docs.map((item) => <tr>
                        <td className="text-center text-muted">{item.facebookId}</td>
                        <td className="text-center">
                            <a href={`https://www.facebook.com/${item.facebookId}`} target="_blank" rel="noreferrer">
                                <img 
                                    className="rounded-circle cursor-pointer" 
                                    data-tooltip-id="my-tooltip" 
                                    data-tooltip-content={item.nameCustomer} 
                                    src={item.avatar ? item.avatar : `${SERVER_URL}/images/avatars/null_avatar.png`} 
                                    alt=""
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = 'https://tathanhan.com/erroravatar.png';
                                    }}
                                    style={{width: 38, height: 38, objectFit: 'cover'}}
                                />
                            </a>
                        </td>
                        <td className="text-center text-muted">{item.nameCustomer}</td>
                        <td className="text-center text-muted">
                            <ToggleWhitelist id={item._id} status={item.whiteList} />
                        </td>
                        <td className="text-center">
                            <button 
                                className="btn btn-sm btn-info me-1 mb-1" 
                                type="button"
                                onClick={() => {
                                    setUpdateInput({
                                        facebookId: item.facebookId,
                                        nameCustomer: item.nameCustomer,
                                        stks: item.bankAccounts.map(item => ({
                                            bankCode: item.bankCode,
                                            stk: item.stk,
                                            name: item.name ? item.name : ''
                                        })),
                                        whiteList: item.whiteList,
                                        phone: item.phone,
                                        description: item.description
                                    })
                                    setCustomer(item)
                                    toggleUpdate()
                                }}
                            >
                                <FontAwesomeIcon icon={faPen}></FontAwesomeIcon>
                            </button>
                            <button className="btn btn-sm btn-danger me-1 mb-1" data-tooltip-id="my-tooltip" data-tooltip-content="Xóa" onClick={() => { setCustomer(item);setDeleteModal(true)}}>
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
                            totalPages={customers.totalPages}
                            currentPage={customers.page}
                            hasPrevPage={customers.hasPrevPage}
                            hasNextPage={customers.hasNextPage}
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
            <ModalHeader toggle={toggleCreate}>Thêm customer</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleCreate()}>
                <Row className="mb-4">    
                    <Col md={2}>    
                        <Label>Facebook ID</Label>    
                    </Col>    
                    <Col md={4}>    
                        <Input  
                            type="text" 
                            name="facebookId" 
                            id="facebookId"    
                            value={createInput.facebookId}    
                            onChange={(e) => setCreateInput((prev) => ({ ...prev, facebookId: e.target.value }))}
                        />    
                    </Col>   
                    <Col md={1}>    
                        <Label>Tên</Label>    
                    </Col>    
                    <Col md={5}>    
                        <Input  
                            type="text" 
                            name="nameCustomer" 
                            id="nameCustomer"    
                            value={createInput.nameCustomer}    
                            onChange={(e) => setCreateInput((prev) => ({ ...prev, nameCustomer: e.target.value }))}
                        />    
                    </Col>   
                </Row> 
                <Row className="mb-4">    
                    <Col md={2}>    
                        <Label>Số điện thoại</Label>    
                    </Col>    
                    <Col md={10}>    
                        <Input  
                            type="text" 
                            name="phone" 
                            id="phone"    
                            value={createInput.phone}    
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setCreateInput((prev) => ({ ...prev, phone: match ? match[0] : '' }))
                            }}
                        />    
                    </Col>    
                </Row> 
                <Row className="mb-4">    
                    <Col md={2}>    
                        <Label>Description</Label>    
                    </Col>    
                    <Col md={10}>    
                        <CKEditor
                            initData={createInput.description}
                            onChange={(e) => {
                                setCreateInput((prev) => ({
                                    ...prev,
                                    description: e.editor.getData()
                                }))
                            }}
                            
                        /> 
                    </Col>    
                </Row> 
                <Row className="mb-4">
                    <Col md={2}>
                        <Label>TK ngân hàng</Label>
                    </Col>
                    <Col md={10}>
                        <Row>
                            <Col md={3} className="mb-2">
                                <Select
                                    value={banks
                                        .map(bank => ({ value: bank.bankCode, label: bank.bankName }))
                                        .find(option => option.value === stk.bankCode) || null}
                                    onChange={selected => {
                                            setStk(prev => ({ ...prev, bankCode: selected.value }));
                                        }
                                    }
                                    options={banks.map(bank => ({
                                        value: bank.bankCode,
                                        label: bank.bankName
                                    }))}
                                    placeholder="Ngân hàng"
                                />
                            </Col>
                            <Col md={4} className="mb-2">
                                <Input
                                    type="text"
                                    name="stk"
                                    value={stk.stk}
                                    onChange={(e) => {
                                        const filtered = e.target.value.replace(/[^a-zA-Z0-9]/g, '');
                                        setStk((prev) => ({ ...prev, stk: filtered }));
                                    }}
                                    placeholder="Số tài khoản"
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.stopPropagation();
                                            handleAddStk();
                                        }
                                    }}
                                />
                            </Col>
                            <Col md={5} className="mb-2">
                                <InputGroup>
                                    <Input
                                        type="text"
                                        name="nameBank"
                                        value={stk.name}
                                        onChange={(e) => setStk((prev) => ({ ...prev, name: e.target.value }))}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.stopPropagation();
                                                handleAddStk();
                                            }
                                        }}
                                        placeholder="Chủ tài khoản"
                                    />
                                    <button className="input-group-text" onClick={handleAddStk}>
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            height={19}
                                            viewBox="0 0 56 56"
                                            width={19}
                                            fill="#545cd8"
                                        >
                                            <path d="m47.7928 9.5547c-1.2187 0-2.0859.8437-2.0859 2.0625 0 .8438.0469 1.5938.0469 2.7187 0 8.6953-3 12.2344-11.625 12.2344h-16.1485l-5.7656.3516 7.8985-7.2422 5.2031-5.2969c.375-.375.5859-.914.5859-1.4766 0-1.1718-.914-2.0156-2.0625-2.0156-.5625 0-1.0547.1875-1.5234.6328l-15.586 15.5625c-.4687.4453-.7265 1.0078-.7265 1.5703 0 .586.2578 1.125.7265 1.5938l15.5157 15.4922c.539.4922 1.0312.7031 1.5937.7031 1.1485 0 2.0625-.8437 2.0625-2.0156 0-.5625-.2109-1.1016-.5859-1.5l-5.2031-5.2969-7.875-7.1953 5.7421.3281h16.3594c11.1328 0 15.6565-4.875 15.6565-16.2187 0-1.3828-.047-2.5313-.1877-3.2578-.2112-.9376-.7733-1.7344-2.0157-1.7344z" />
                                        </svg>
                                    </button>
                                </InputGroup>
                                
                            </Col>
                        </Row>
                        <ListGroup>
                            {createInput.stks.map((item, index) => {
                                return <ListGroupItem key={index}>
                                    <div className="todo-indicator bg-warning" />
                                            <div className="widget-content p-0">
                                                <div className="widget-content-wrapper">
                                                    <div className="widget-content-left">
                                                        <div className="widget-heading">
                                                            {getBankName(item.bankCode)} - {item.stk} - {item.name}
                                                        </div>
                                                    </div>
                                                    <div className="widget-content-right">
                                                    <Button className="border-0 btn-transition" outline color="danger" onClick={()=>{handleDeleteStk(item)}}>
                                                        <FontAwesomeIcon icon={faTrashAlt} />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                </ListGroupItem>
                            })}
                        </ListGroup>
                    </Col>
                </Row>
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={toggleCreate}>Hủy</Button>
                <Button color="primary" className="me-1" onClick={handleCreate} disabled={createLoading}>{ createLoading ? 'Đang tạo...' : 'Tạo'}</Button>
            </ModalFooter>
        </Modal>

        <Modal isOpen={updateModal} toggle={toggleUpdate} className="modal-lg" style={{marginTop: '10rem'}}>
            <ModalHeader toggle={toggleUpdate}>Sửa customer</ModalHeader>
            <ModalBody className="p-4" onKeyDown={(e) => e.key === "Enter" && !createLoading && handleUpdate()}>
                <Row className="mb-4">    
                    <Col md={2}>    
                        <Label>Facebook ID</Label>    
                    </Col>    
                    <Col md={4}>    
                        <Input  
                            type="text" 
                            name="facebookId" 
                            id="facebookId"    
                            value={updateInput.facebookId}    
                            onChange={(e) => setUpdateInput((prev) => ({ ...prev, facebookId: e.target.value }))}
                        />    
                    </Col>   
                    <Col md={1}>    
                        <Label>Tên</Label>    
                    </Col>    
                    <Col md={5}>    
                        <Input  
                            type="text" 
                            name="nameCustomer" 
                            id="nameCustomer"    
                            value={updateInput.nameCustomer}    
                            onChange={(e) => setUpdateInput((prev) => ({ ...prev, nameCustomer: e.target.value }))}
                        />    
                    </Col>   
                </Row> 
                <Row className="mb-4">    
                    <Col md={2}>    
                        <Label>Số điện thoại</Label>    
                    </Col>    
                    <Col md={10}>    
                        <Input  
                            type="text" 
                            name="phone" 
                            id="phone"    
                            value={updateInput.phone}    
                            onChange={(e) => {
                                const value = e.target.value;
                                const match = value.match(/(\d+)/);
                                setUpdateInput((prev) => ({ ...prev, phone: match ? match[0] : '' }))
                            }}
                        />    
                    </Col>    
                </Row> 
                <Row className="mb-4">    
                    <Col md={2}>    
                        <Label>Description</Label>    
                    </Col>    
                    <Col md={10}>    
                        <CKEditor
                            initData={updateInput.description}
                            onChange={(e) => {
                                setUpdateInput({
                                    ...updateInput,
                                    description: e.editor.getData()
                                })
                            }}
                            
                        /> 
                    </Col>    
                </Row> 
                <Row className="mb-4">
                    <Col md={2}>
                        <Label>TK ngân hàng</Label>
                    </Col>
                    <Col md={10}>
                        <Row>
                            <Col md={3} className="mb-2">
                                <Select
                                    value={banks
                                        .map(bank => ({ value: bank.bankCode, label: bank.bankName }))
                                        .find(option => option.value === stk.bankCode) || null}
                                    onChange={selected => {
                                            setStk(prev => ({ ...prev, bankCode: selected.value }));
                                        }
                                    }
                                    options={banks.map(bank => ({
                                        value: bank.bankCode,
                                        label: bank.bankName
                                    }))}
                                    placeholder="Ngân hàng"
                                />
                            </Col>
                            <Col md={4} className="mb-2">
                                <Input
                                    type="text"
                                    name="stk"
                                    value={stk.stk}
                                    onChange={(e) => {
                                        const filtered = e.target.value.replace(/[^a-zA-Z0-9]/g, '');
                                        setStk((prev) => ({ ...prev, stk: filtered }));
                                    }}
                                    placeholder="Số tài khoản"
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.stopPropagation();
                                            handleAddStk();
                                        }
                                    }}
                                />
                            </Col>
                            <Col md={5} className="mb-2">
                                <InputGroup>
                                    <Input
                                        type="text"
                                        name="nameBank"
                                        value={stk.name}
                                        onChange={(e) => setStk((prev) => ({ ...prev, name: e.target.value }))}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.stopPropagation();
                                                handleAddStkUpdate();
                                            }
                                        }}
                                        placeholder="Chủ tài khoản"
                                    />
                                    <button className="input-group-text" onClick={handleAddStkUpdate}>
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            height={19}
                                            viewBox="0 0 56 56"
                                            width={19}
                                            fill="#545cd8"
                                        >
                                            <path d="m47.7928 9.5547c-1.2187 0-2.0859.8437-2.0859 2.0625 0 .8438.0469 1.5938.0469 2.7187 0 8.6953-3 12.2344-11.625 12.2344h-16.1485l-5.7656.3516 7.8985-7.2422 5.2031-5.2969c.375-.375.5859-.914.5859-1.4766 0-1.1718-.914-2.0156-2.0625-2.0156-.5625 0-1.0547.1875-1.5234.6328l-15.586 15.5625c-.4687.4453-.7265 1.0078-.7265 1.5703 0 .586.2578 1.125.7265 1.5938l15.5157 15.4922c.539.4922 1.0312.7031 1.5937.7031 1.1485 0 2.0625-.8437 2.0625-2.0156 0-.5625-.2109-1.1016-.5859-1.5l-5.2031-5.2969-7.875-7.1953 5.7421.3281h16.3594c11.1328 0 15.6565-4.875 15.6565-16.2187 0-1.3828-.047-2.5313-.1877-3.2578-.2112-.9376-.7733-1.7344-2.0157-1.7344z" />
                                        </svg>
                                    </button>
                                </InputGroup>
                                
                            </Col>
                        </Row>
                        <ListGroup>
                            {updateInput.stks.map((item, index) => {
                                return <ListGroupItem key={index}>
                                    <div className="todo-indicator bg-warning" />
                                            <div className="widget-content p-0">
                                                <div className="widget-content-wrapper">
                                                    <div className="widget-content-left">
                                                        <div className="widget-heading">
                                                            {getBankName(item.bankCode)} - {item.stk} - {item.name}
                                                        </div>
                                                    </div>
                                                    <div className="widget-content-right">
                                                    <Button className="border-0 btn-transition" outline color="danger" onClick={()=>{handleDeleteStkUpdate(item)}}>
                                                        <FontAwesomeIcon icon={faTrashAlt} />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                </ListGroupItem>
                            })}
                        </ListGroup>
                    </Col>
                </Row>
            </ModalBody>
            <ModalFooter>
                <Button color="secondary" onClick={toggleUpdate}>Hủy</Button>
                <Button color="primary" className="me-1" onClick={handleUpdate} disabled={createLoading}>{ createLoading ? 'Đang lưu...' : 'Lưu'}</Button>
            </ModalFooter>
        </Modal>
        <Modal isOpen={deleteModal} toggle={toggleDelete}>
            <ModalHeader toggle={toggleDelete}>Xoá customer</ModalHeader>
            <ModalBody>
                Facebook Id: {customer?.facebookId} <br />
                Tên: {customer?.nameCustomer} <br />
                Số điện thoại: {customer?.phone} <br />
                Mô tả: {customer?.description} <br />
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

export default CustomerTable;