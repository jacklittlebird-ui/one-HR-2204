/** Addition and removal mirror between paired lists, never ordinary/three-month lists. */
export const linkedPermitLists = {
  security_airports_renew: 'ports_security_renew',
  ports_security_renew: 'security_airports_renew',
  security_airports_issue_3months: 'ports_security_issue_3months',
  ports_security_issue_3months: 'security_airports_issue_3months',
  security_airports_issue: 'ports_security_issue',
  ports_security_issue: 'security_airports_issue',
  security_cairo_renew: 'port_authority_renew',
  port_authority_renew: 'security_cairo_renew',
  security_cairo_issue: 'port_authority_issue',
  port_authority_issue: 'security_cairo_issue',
} as const;
