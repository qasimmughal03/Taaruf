import Capacitor
import Contacts
import ContactsUI
import UIKit

@objc(ContactEditorPlugin)
public final class ContactEditorPlugin: CAPPlugin, CAPBridgedPlugin, CNContactViewControllerDelegate {
    public let identifier = "ContactEditorPlugin"
    public let jsName = "ContactEditor"
    public let pluginMethods = [CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise)]
    private var pending: CAPPluginCall?

    @objc func open(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let host = self.bridge?.viewController, host.presentedViewController == nil,
                  self.pending == nil, let name = call.getString("name"),
                  !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                call.reject("Contact editor unavailable")
                return
            }
            let person = CNMutableContact()
            // Keep display labels and Unicode intact without guessing a surname.
            person.givenName = name
            person.organizationName = call.getString("company", "")
            person.jobTitle = call.getString("title", "")
            person.note = call.getString("notes", "")
            let labels = ["Mobile": CNLabelPhoneNumberMobile, "Work": CNLabelWork,
                          "Fax": CNLabelPhoneNumberWorkFax, "Other": CNLabelOther]
            let phones = call.getArray("phones", [String: String].self) ?? []
            person.phoneNumbers = phones.map { phone in
                let ext = phone["ext"] ?? ""
                let number = (phone["number"] ?? "") + (ext.isEmpty ? "" : ";" + ext)
                return CNLabeledValue(label: labels[phone["label"] ?? ""] ?? CNLabelOther,
                                      value: CNPhoneNumber(stringValue: number))
            }
            if let email = call.getString("email"), !email.isEmpty {
                person.emailAddresses = [CNLabeledValue(label: CNLabelWork, value: email as NSString)]
            }
            if let url = call.getString("website"), !url.isEmpty {
                person.urlAddresses = [CNLabeledValue(label: CNLabelWork, value: url as NSString)]
            }
            if let address = call.getString("address"), !address.isEmpty {
                let postal = CNMutablePostalAddress()
                postal.street = address
                person.postalAddresses = [CNLabeledValue(label: CNLabelWork, value: postal as CNPostalAddress)]
            }
            let editor = CNContactViewController(forNewContact: person)
            editor.delegate = self
            let nav = UINavigationController(rootViewController: editor)
            nav.isModalInPresentation = true
            self.pending = call
            host.present(nav, animated: true)
        }
    }

    public func contactViewController(_ viewController: CNContactViewController,
                                      didCompleteWith contact: CNContact?) {
        let call = pending
        pending = nil
        viewController.navigationController?.dismiss(animated: true) {
            call?.resolve(["status": contact == nil ? "cancelled" : "saved"])
        }
    }
}
