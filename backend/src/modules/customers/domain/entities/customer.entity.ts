export interface CustomerProps {
  id: string;
  fullName: string;
  email: string;
  phone: string;
}

export class Customer {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;

  constructor(props: CustomerProps) {
    const fullName = props.fullName.trim();
    const email = props.email.trim().toLowerCase();
    const phone = props.phone.trim();

    if (!fullName) {
      throw new Error('Customer fullName is required');
    }
    if (!email.includes('@')) {
      throw new Error('Customer email is invalid');
    }
    if (!phone) {
      throw new Error('Customer phone is required');
    }

    this.id = props.id;
    this.fullName = fullName;
    this.email = email;
    this.phone = phone;
  }
}