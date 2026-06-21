import React from "react";
import UserStore from "../../stores/UserStore";
import Modal from "react-modal";
import Can from "../authentication/Can";
import SubmitButton from "../reusableComponents/SubmitButton";
import InputField from "../reusableComponents/InputField";
import { DropdownList, Multiselect } from "react-widgets";
import Table from "../reusableComponents/ReactTable";
import UserEditForm from "./UserEditForm";
import { alertService } from "../common/alert.service";

class AccountManager extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      users: [],
      loadedUsers: false,
      addDisabled: false,
      newUsername: "",
      newEmail: "",
      roles: [],

      usersColumns: [
        { Header: "Username", accessor: "username" },
        { Header: "Email", accessor: "email" },
        {
          Header: "Permissions",
          accessor: (data) => {
            let output = [];
            data.permissions.forEach((perm) => {
              output.push(perm.name);
            });
            return output.join(", ");
          },
        },
      ],
    };
  }

  async componentDidMount() {
    this.getUsers();
    this.getEmployees();
    this.getPermissions();
  }

  async getPermissions() {
    if (!UserStore.isLoggedIn || !UserStore.username) {
      return;
    }
    try {
      let res = await fetch("/getPermissions", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });
      let result = await res.json();
      if (result && result.success) {
        this.setState({
          roles: result.permissions,
        });
      } else if (result && result.success === false) {
      }
    } catch (e) {
      console.log(e);
    }
  }

  setInputValue(property, val) {
    val = val.trim();

    this.setState({
      [property]: val,
    });
  }
  handleKeyDownAddUser(e) {
    if (e.key === "Enter") {
    }
  }

  async getEmployees() {
    if (!UserStore.isLoggedIn || !UserStore.username) {
      return;
    }
    try {
      let res = await fetch("/getEmployees", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          employeesList: result.employees,
        });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async addUser() {
    if (
      !UserStore.isLoggedIn ||
      !UserStore.username ||
      !this.state.newUsername ||
      !this.state.newPermissions ||
      this.state.newUsername === ""
    ) {
      alertService.warn(
        "Please fill in all the details for the new user, and make sure the email is @renrns.com"
      );
      return;
    }

    this.setState({ addDisabled: true });
    try {
      let res = await fetch("/addUser", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: this.state.newUsername,
          employee: this.state.newEmployee,
          permissions: this.state.newPermissions,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          newUsername: "",
          newPermissions: [],
          newEmployee: "",
        });
        alertService.success("Successfully created user!");
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setState({ addDisabled: false });
  }
  async getUsers() {
    if (!UserStore.isLoggedIn || !UserStore.username) {
      return;
    }
    try {
      let res = await fetch("/getUsers", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          users: result.users,
          loadedUsers: true,
        });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async selectUser(index) {
    this.setState({ openModal: true, selectedUser: this.state.users[index] });
  }

  render() {
    if (!this.state.loadedUsers) {
      return (
        <div className="app">
          <h1>Loading...</h1>
        </div>
      );
    }
    return (
      <div className="app">
        <div className="container2">
          <div className="box panel extraWide">
            <h2>Users:</h2>
            <Table
              columns={this.state.usersColumns}
              data={this.state.users}
              getRowProps={(row) => ({
                className: "clickable",
                onClick: () => this.selectUser(row.index),
              })}
            />
          </div>
          <div className="panel">
            <h1 className="descriptor">
              The account manager page can be used to manage all website users
              and create new ones. On the left is a list of users. Depending on
              what permissions you have you may see additional content on this
              page.
            </h1>
            <Can
              role={UserStore.permissions}
              perform="users:add"
              yes={() => (
                <div className="box center">
                  New User Box <br />
                  <div className="instructions">
                    Please enter the new users username and email. These both
                    must be unique. <br />
                    When selecting permissions choose from the drop down to add
                    it to the list, you can reset the list at any time.
                  </div>
                  <br />
                  Username:{" "}
                  <InputField
                    type="text"
                    placeholder="Username"
                    value={this.state.newUsername ? this.state.newUsername : ""}
                    onChange={(val) => this.setInputValue("newUsername", val)}
                    onKeyDown={(e) => {}}
                  />{" "}
                  Employee:
                  <DropdownList
                    filter
                    data={this.state.employeesList}
                    textField="name"
                    value={this.state.newEmployee}
                    onChange={(val) => this.setState({ newEmployee: val })}
                  />
                  Permissions:
                  <Multiselect
                    data={this.state.roles}
                    textField="name"
                    value={this.state.newPermissions}
                    onChange={(val) =>
                      this.setState({
                        newPermissions: val,
                      })
                    }
                  />
                  <SubmitButton
                    text="Add User"
                    disabled={this.state.addDisabled}
                    onClick={() => {
                      this.addUser();
                    }}
                  />
                </div>
              )}
              no={() => {}}
            />
          </div>
        </div>

        <Modal
          className="popup"
          isOpen={this.state.openModal}
          onRequestClose={() => {
            this.setState({ openModal: false });
          }}
        >
          <div className="app container">
            <UserEditForm user={this.state.selectedUser} />
            <SubmitButton
              text="Close"
              onClick={() => {
                this.setState({ openModal: false });
              }}
            />
          </div>
        </Modal>
      </div>
    );
  }
}

export default AccountManager;
