import React from "react";
import { Tab, Tabs, TabList, TabPanel } from "react-tabs";
import "./react-tabs.css";
import Modal from "react-modal";
import Bids from "./BidsPage";
import Contract from "./ContractPage";
import Customers from "./CustomersPage";
import CLEISKULookup from "./CLEISKULookup";
import PortalManagement from "./PortalManagement";
import Defence from "./DefencePage";
import { Portal } from "@material-ui/core";
import Can from "../authentication/Can";
import UserStore from "../../stores/UserStore";
import AwardedInProgress from "./AwardedInProgressPage";

Modal.setAppElement("#root");

class Sales extends React.Component {
    constructor(props){
        super(props);
        this.state = {
            tabIndex: this.props.location.state?this.props.location.state.tabIndex:0,
            preSelectedCustomerName: "",
        }
        this.goToCustomer = this.goToCustomer.bind(this);
    }

    goToCustomer(customer){
        this.setState({preSelectedCustomerName: customer, tabIndex: 0})
    }

    render(){

        return (
            <div className="app">
                <div className="container2">          
                    <Can
                        role={UserStore.permissions}
                        perform="portalmanagement:visit"
                        yes={() => (
                            <Tabs
                                className="stretch"
                                selectedIndex={this.state.tabIndex}
                                onSelect={(index) => this.setState({ tabIndex: index })}
                            >          
                                <TabList>
                                    <Tab><h2>Customers</h2></Tab>
                                    <Tab><h2>Bids</h2></Tab>
                                    <Tab><h2>Awarded, In Progress</h2></Tab>
                                    <Tab><h2>SLAs</h2></Tab>
                                    <Tab><h2>CLEI / SKU Lookup</h2></Tab>
                                    <Tab><h2>Portal Management</h2></Tab>
                                    <Tab><h2>Defense</h2></Tab>
                                </TabList>

                                <TabPanel>
                                    <Customers preSelectedCustomerName={this.state.preSelectedCustomerName}/>
                                </TabPanel>

                                <TabPanel>
                                    <Bids goToCustomer={this.goToCustomer}/>
                                </TabPanel>

                                <TabPanel>
                                    <AwardedInProgress/>
                                </TabPanel>

                                <TabPanel>
                                    <Contract 
                                        slaHidden={this.props.location.state?this.props.location.state.hidden:true}
                                        slaName={this.props.location.state?this.props.location.state.name:""}
                                        slaSKU={this.props.location.state?this.props.location.state.sku:""}
                                        goToCustomer={this.goToCustomer}/>
                                </TabPanel>

                                <TabPanel>
                                    <CLEISKULookup/>
                                </TabPanel>

                                <TabPanel>
                                    <PortalManagement/>
                                </TabPanel>

                                <TabPanel>
                                    <Defence/>
                                </TabPanel>
                            </Tabs>
                        )}
                        no={() => (
                            <Tabs
                                className="stretch"
                                selectedIndex={this.state.tabIndex}
                                onSelect={(index) => this.setState({ tabIndex: index })}
                            >          
                                <TabList>
                                    <Tab><h2>Customers</h2></Tab>
                                    <Tab><h2>Bids</h2></Tab>
                                    <Tab><h2>SLAs</h2></Tab>
                                    <Tab><h2>Defense</h2></Tab>
                                </TabList>

                                <TabPanel>
                                    <Customers preSelectedCustomerName={this.state.preSelectedCustomerName}/>
                                </TabPanel>

                                <TabPanel>
                                    <Bids goToCustomer={this.goToCustomer}/>
                                </TabPanel>

                                <TabPanel>
                                    <Contract goToCustomer={this.goToCustomer}/>
                                </TabPanel>

                                <TabPanel>
                                    <Defence/>
                                </TabPanel>
                            </Tabs>
                        )}
                    />
                </div>
            </div>
        )
    }
}

export default Sales