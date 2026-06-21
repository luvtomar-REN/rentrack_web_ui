import React from "react";
import { observer } from "mobx-react";
import LoginForm from "./components/authentication/LoginForm";
import UserStore from "./stores/UserStore";
import NavBar from "./components/navigation/NavBar";
import Splash from "./components/pages/Home";
import { BrowserRouter as Router, Switch, Route } from "react-router-dom";
import "react-widgets/dist/css/react-widgets.css";
import "./App.css";
import ProtectedRoute from "./components/navigation/ProtectedRoute";
import Profile from "./components/pages/Profile";
import Forgot from "./components/pages/Forgot";
import Reset from "./components/pages/Reset";
import AccountManager from "./components/pages/AccountManager";
import Products from "./components/pages/ProductsPage";
import Contract from "./components/pages/ContractPage";
import LinkBox from "./components/common/linkBox";
import { Alert } from "./components/common/Alert";
import Vendors from "./components/pages/VendorsPage";
import Orders from "./components/pages/OrdersPage";
import Sales from "./components/pages/SalesPage";
import HR from "./components/pages/HRPage";
import NotFound from "./components/pages/NotFound";
import Ops from "./components/pages/OpsPage"

class App extends React.Component {
  async componentDidMount() {
    try {
      let res = await fetch("/isLoggedIn", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();

      if (result && result.success) {
        UserStore.loading = false;
        UserStore.isLoggedIn = true;
        UserStore.username = result.username;
        UserStore.permissions = result.permissions;
      } else {
        UserStore.loading = false;
        UserStore.isLoggedIn = false;
        UserStore.permissions = [{ name: "visitor" }];
      }
    } catch (e) {
      UserStore.loading = false;
      UserStore.isLoggedIn = false;
      UserStore.permissions = [{ name: "visitor" }];
      console.log(e);
    }
  }

  render() {
    if (UserStore.loading) {
      return (
        <div className="app">
          <div className="container">
            <p>Loading, please wait..</p>
          </div>
        </div>
      );
    } else {
      return (
        <Router>
          <NavBar />
          <Switch>
            <ProtectedRoute
              path="/profile"
              exact
              pageName="profile"
              component={Profile}
            />
            <ProtectedRoute
              path="/vendors"
              exact
              pageName="vendors"
              component={Vendors}
            />
            <ProtectedRoute
              path="/acctmgr"
              exact
              pageName="account-manager"
              component={AccountManager}
            />
            <ProtectedRoute
              path="/orders"
              exact
              pageName="orders"
              component={Orders}
            />
            <ProtectedRoute
              path="/products"
              exact
              pageName="products"
              component={Products}
            />

            <ProtectedRoute
              path="/sales"
              exact
              pageName="sales"
              component={Sales}
            />

            <ProtectedRoute
              path="/orders"
              exact
              pageName="orders"
              component={Orders}
            />

            <ProtectedRoute
              path="/ops"
              exact
              pageName="ops"
              component={Ops}
            />

            <ProtectedRoute
              path="/hr"
              exact
              pageName="hr"
              component={HR}
            />
            <Route path="/login" exact component={LoginForm} />
            <Route path="/forgot" exact component={Forgot} />
            <Route path="/reset" exact component={Reset} />
            <Route path="/reset/:token" component={Reset} />
            <Route path="/" exact component={Splash} />
            <Route component={NotFound} />
          </Switch>
          <div className="alertArea">
            <Alert />
          </div>
          <LinkBox></LinkBox>
        </Router>
      );
    }
  }
}

export default observer(App);
