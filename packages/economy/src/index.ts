export class Wallet {
 private balance=0;
 get amount(){return this.balance;}
 credit(amount:number){this.validate(amount);if(!Number.isSafeInteger(this.balance+amount))throw new RangeError("Overflow");this.balance+=amount;}
 debit(amount:number){this.validate(amount);if(amount>this.balance)return false;this.balance-=amount;return true;}
 private validate(amount:number){if(!Number.isSafeInteger(amount)||amount<=0)throw new RangeError("Invalid minor units");}
}