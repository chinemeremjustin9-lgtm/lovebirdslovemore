
// ======================================
// EMOTIONAL SUPPORT PACKAGE NOTIFICATION
// ======================================

const packageButtons = document.querySelectorAll(".package-policy-trigger");
console.log("Package buttons found:", packageButtons.length);

const policyNotice = document.getElementById("policy-notice");
console.log("Policy notice found:", policyNotice);
const reviewPolicyLink = document.getElementById("review-policy-link");

const closePolicyNotice = document.getElementById("close-policy-notice");

let selectedService = "";
let selectedPackage = "";

// PACKAGE SELECTION
packageButtons.forEach(button => {
  
  button.addEventListener("click", function(event) {
    
    event.preventDefault();
    
    selectedService = this.dataset.service;
    selectedPackage = this.dataset.package;
    
    policyNotice.hidden = false;
    
  });
  
});

// REVIEW BOOKING POLICIES
if (reviewPolicyLink) {
  
  reviewPolicyLink.addEventListener("click", function(event) {
    
    event.preventDefault();
    
    const destination =
      "booking-policies.html?service=" +
      encodeURIComponent(selectedService) +
      "&package=" +
      encodeURIComponent(selectedPackage);
    
    window.location.href = destination;
    
  });
  
}

// CLOSE NOTIFICATION
if (closePolicyNotice) {
  
  closePolicyNotice.addEventListener("click", function() {
    
    policyNotice.hidden = true;
    
  });
  
}