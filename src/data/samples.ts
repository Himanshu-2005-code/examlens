/**
 * Sample past papers for the demo. These are written for ExamLens in the
 * style of an undergraduate Database Management Systems end-semester exam;
 * they are not copied from any university's papers.
 */
export const SAMPLE_COURSE = "Database Management Systems (sample)";

export const SAMPLE_PAPERS: Array<{ name: string; text: string }> = [
  {
    name: "DBMS End-Sem 2021.txt",
    text: `B.Tech End Semester Examination, December 2021
Database Management Systems        Time: 3 hours        Max. Marks: 60
Note: Attempt all questions.

Q1. (a) Explain the three-schema architecture of a DBMS and the idea of data independence. [5]
(b) Differentiate between a primary key, a candidate key and a super key with examples. [3]
Q2. Draw an ER diagram for a university database with students, courses, instructors and enrolments. Convert the ER diagram into relational tables. [8]
Q3. (a) Define functional dependency. Compute the closure of attributes {A, B} for R(A,B,C,D,E) with F = {A->C, B->D, CD->E}. [4]
(b) What is BCNF? Decompose the relation into BCNF and check whether the decomposition is lossless. [6]
Q4. (a) State the ACID properties of a transaction. [4]
(b) Explain conflict serializability with a precedence graph example. [6]
Q5. Write SQL queries for the schema Employee(eid, name, dept, salary) and Dept(did, dname): (i) department with the highest average salary (ii) employees earning more than their department average. [8]
Q6. (a) Explain the structure of a B+ tree index and show insertion of keys 5, 15, 25, 35, 45 into a B+ tree of order 3. [6]
(b) Compare dense and sparse indexing. [2]
Q7. Explain the two-phase locking protocol and how it guarantees serializability. [5]
Q8. Write short notes on deadlock detection and prevention in databases. [3]`,
  },
  {
    name: "DBMS End-Sem 2022.txt",
    text: `B.Tech End Semester Examination, November 2022
Database Management Systems        Max. Marks: 60

Q1. (a) What is data independence? Explain logical and physical data independence. [4]
(b) Explain the different types of keys in the relational model: super key, candidate key, primary key and foreign key. [4]
Q2. Design an ER diagram for a hospital management system with patients, doctors, appointments and wards, and reduce it to relational schema. [8]
Q3. (a) Explain 1NF, 2NF and 3NF normal forms with suitable examples. [6]
(b) Find the candidate keys of R(A,B,C,D) with functional dependencies {A->B, B->C, C->D}. [4]
Q4. (a) Explain the ACID properties of transactions with a banking example. [5]
(b) Draw the precedence graph for the given schedule and check whether it is conflict serializable. [5]
Q5. Write SQL queries using GROUP BY, HAVING and nested subqueries on Student(roll, name, branch, cgpa) to find branches whose average cgpa exceeds 8. [6]
Q6. Explain hashing based indexing: static hashing versus extendible hashing. [6]
Q7. (a) Describe the two-phase locking protocol. Show that strict 2PL avoids cascading rollbacks. [6]
(b) What is a deadlock? Explain wait-die and wound-wait deadlock prevention schemes. [4]
Q8. Explain log-based recovery with deferred and immediate database modification. [6]
Q9. Explain database triggers with an example. How are triggers different from stored procedures? [4]`,
  },
  {
    name: "DBMS End-Sem 2023.txt",
    text: `End Semester Examination 2023
Course: Database Management Systems       Maximum Marks: 60

Q1. (a) Explain the three level schema architecture of DBMS. [4]
(b) Differentiate between DBMS and file processing system. [2]
Q2. Draw an ER diagram for an online shopping system with customers, orders, products and payments. Map the ER model into relational tables showing primary keys and foreign keys. [8]
Q3. (a) Compute the attribute closure and a canonical cover for F = {A->BC, B->C, A->B, AB->C}. [5]
(b) Decompose R(A,B,C,D,E) into BCNF and check lossless join and dependency preservation. [7]
Q4. (a) Explain the states of a transaction with a state diagram. [3]
(b) Test the given schedule for conflict serializability using a precedence graph. Is it view serializable? [5]
Q5. Write SQL queries with joins and aggregate functions for Library(book_id, title, author) and Issue(book_id, member_id, date): members who issued more than three books. [8]
Q6. (a) Insert keys 10, 20, 5, 6, 12, 30, 7, 17 into a B+ tree of order 4 and show each split. [6]
(b) Explain clustered versus non-clustered indexing. [2]
Q7. Explain timestamp ordering protocol for concurrency control and compare it with two phase locking. [6]
Q8. Explain the ARIES recovery algorithm and the role of checkpoints in log based recovery. [6]`,
  },
  {
    name: "DBMS End-Sem 2024.txt",
    text: `End Semester Examination, December 2024
Database Management Systems                Max. Marks: 60

Q1. (a) Explain data independence and the three-schema architecture. [5]
(b) Compare the relational model with the network and hierarchical data models. [3]
Q2. Draw an ER diagram for a library management system with books, members, loans and fines. Convert the ER diagram to relational schema. [8]
Q3. (a) Define functional dependency and explain Armstrong's axioms. Compute the closure of {A} for the given FDs. [5]
(b) Explain BCNF and 3NF. Decompose the given relation into BCNF and show it is a lossless decomposition. [7]
Q4. (a) Explain ACID properties of a transaction. [4]
(b) Check whether the schedule is conflict serializable by drawing its precedence graph. [4]
Q5. Write SQL queries for Orders(oid, cid, amount, odate) and Customer(cid, name, city): (i) top 3 customers by total order amount (ii) cities with no orders in 2024, using joins and subqueries. [8]
Q6. Explain the B+ tree index. Insert 8, 3, 12, 20, 25, 1, 9 into a B+ tree of order 3. [6]
Q7. (a) Explain the two phase locking protocol and its variants: strict 2PL and rigorous 2PL. [5]
(b) Explain deadlock detection using a wait-for graph. [3]
Q8. Explain query optimization: heuristic optimization and cost based optimization using relational algebra trees. [5]
Q9. What is a trigger? Write a trigger that logs every update to an Employee table and compare triggers with stored procedures. [4]`,
  },
  {
    name: "DBMS End-Sem 2025.txt",
    text: `End Semester Examination, December 2025
Database Management Systems                Max. Marks: 60

Q1. (a) Explain the three-schema architecture and data independence in DBMS. [4]
(b) Explain super key, candidate key, primary key and foreign key with examples. [4]
Q2. Design an ER diagram for a railway reservation system with trains, passengers, tickets and stations. Convert it into relational tables. [8]
Q3. (a) Find all candidate keys and the canonical cover for R(A,B,C,D,E) with FDs {A->B, BC->E, ED->A}. [5]
(b) Decompose the relation into BCNF. Is the decomposition lossless and dependency preserving? [5]
Q4. (a) Explain ACID properties with an example of a fund transfer transaction. [4]
(b) Explain conflict serializability and test the schedule using a precedence graph. [4]
Q5. Write SQL queries using joins, GROUP BY and HAVING for Employee(eid, name, dept, salary): departments with more than five employees and their average salary. [8]
Q6. (a) Explain extendible hashing with an example of bucket splitting. [5]
(b) Compare B+ tree indexing with hash indexing. [3]
Q7. Explain query optimization and the use of relational algebra equivalence rules in heuristic optimization. [6]
Q8. Explain NoSQL databases and the CAP theorem. Compare key-value stores and document databases with relational databases. [5]
Q9. Explain log based recovery with checkpoints. [4]`,
  },
];

export const SAMPLE_SYLLABUS = `Introduction: file systems vs DBMS, three schema architecture, data independence
Data models: relational, hierarchical and network models
ER model: entities, relationships, ER diagram to relational mapping
Relational model: keys, integrity constraints, relational algebra and relational calculus
SQL: joins, nested subqueries, aggregate functions, views and triggers
Normalization: functional dependencies, closure, canonical cover, 1NF 2NF 3NF BCNF, lossless decomposition
Transactions: ACID properties, transaction states, conflict serializability
Concurrency control: two phase locking, timestamp ordering, deadlock handling
Recovery: log based recovery, checkpoints, ARIES
Indexing: B+ tree, hashing, clustered indexes
Query processing and query optimization
Distributed databases and two phase commit
NoSQL databases and the CAP theorem`;
