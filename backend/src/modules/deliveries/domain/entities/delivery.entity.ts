  export type DeliveryStatus = 'PENDING_PAYMENT' | 'ASSIGNED' | 'CANCELLED';

export interface DeliveryProps {
  id: string;
  transactionId: string;
  customerId: string;
  productId: string;
  address: string;
  city: string;
  department: string;
  postalCode?: string | null;
  status: DeliveryStatus;
}

export class Delivery {
  readonly id: string;
  readonly transactionId: string;
  readonly customerId: string;
  readonly productId: string;
  readonly address: string;
  readonly city: string;
  readonly department: string;
  readonly postalCode: string | null;
  readonly status: DeliveryStatus;

  constructor(props: DeliveryProps) {
    const address = props.address.trim();
    const city = props.city.trim();
    const department = props.department.trim();

    if (!address) {
      throw new Error('Delivery address is required');
    }
    if (!city) {
      throw new Error('Delivery city is required');
    }
    if (!department) {
      throw new Error('Delivery department is required');
    }

    this.id = props.id;
    this.transactionId = props.transactionId;
    this.customerId = props.customerId;
    this.productId = props.productId;
    this.address = address;
    this.city = city;
    this.department = department;
    this.postalCode = props.postalCode?.trim() || null;
    this.status = props.status;
  }

  assign(): Delivery {
    return new Delivery({
      ...this,
      status: 'ASSIGNED',
    });
  }

  cancel(): Delivery {
    return new Delivery({
      ...this,
      status: 'CANCELLED',
    });
  }
}